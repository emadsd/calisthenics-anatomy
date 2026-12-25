package expo.modules.heartratesensor

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** What JavaScript asks the user for before anything here works (src/lib/heartRateSensor.ts). */
private val PERMISSIONS: List<String> =
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
    listOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
  } else {
    listOf(Manifest.permission.ACCESS_FINE_LOCATION)
  }

/**
 * A heart-rate sensor over Bluetooth LE: a chest strap, or a watch that broadcasts its heart rate. One at a time: look
 * for it, connect, pass every reading on. The bytes go to JavaScript as they come (src/features/watch/heart.ts reads
 * them), so everything that can be checked without a phone is checked there.
 *
 * What it does runs on the main thread. Calls answer with the state they met — 'on', or why nothing happened — and
 * never throw for a missing permission or for Bluetooth being off.
 */
@SuppressLint("MissingPermission") // Every call checks state() first.
class HeartRateSensorModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  /** Kept from the start: the app's own context outlives React Native's. */
  private val context: Context by lazy { appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost() }
  private val manager: BluetoothManager?
    get() = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager

  @Volatile
  private var destroyed = false
  private var scanning = false
  private var link: SensorLink? = null

  /**
   * The devices the last scan found, with the name each was reported under. Connecting uses the object from the scan:
   * most sensors have a random address, and one looked up by address alone may not say so.
   */
  private val devices = HashMap<String, BluetoothDevice>()
  private val reported = HashMap<String, String?>()

  override fun definition() = ModuleDefinition {
    Name("HeartRateSensor")

    Events("onAdapter", "onFound", "onScanFailed", "onLink", "onReading")

    Constant("permissions") { PERMISSIONS }

    /** 'unsupported' · 'denied' (a permission is missing) · 'off' · 'on' */
    Function("getState") { state() }

    /** Android's own "Turn on Bluetooth?" question; its settings page where that's missing. */
    AsyncFunction("turnOn") {
      val activity = appContext.currentActivity
      listOf(BluetoothAdapter.ACTION_REQUEST_ENABLE, Settings.ACTION_BLUETOOTH_SETTINGS).any { action ->
        activity != null && runCatching { activity.startActivity(Intent(action)) }.isSuccess
      }
    }.runOnQueue(Queues.MAIN)

    /** Every sensor nearby comes as 'onFound', until stopScan or connect. */
    AsyncFunction("startScan") { startScan() }.runOnQueue(Queues.MAIN)

    AsyncFunction("stopScan") { stopScan() }.runOnQueue(Queues.MAIN)

    /** Devices this phone is connected to already, for any app: a watch may share its heart rate without announcing it. */
    AsyncFunction("connectedDevices") { connectedDevices() }.runOnQueue(Queues.MAIN)

    /** 'onLink' tells how it goes: 'ready' (readings follow) or 'closed' with a reason. */
    AsyncFunction("connect") { id: String -> connect(id) }.runOnQueue(Queues.MAIN)

    AsyncFunction("disconnect") { endLink() }.runOnQueue(Queues.MAIN)

    OnCreate {
      // Sent by the Bluetooth process, not by the system server: marked "not exported" it would never arrive.
      // This runs while the app starts, so nothing may go wrong here: without it, only "Bluetooth is on again" is missed.
      runCatching { context.registerReceiver(adapterReceiver, IntentFilter(BluetoothAdapter.ACTION_STATE_CHANGED)) }
    }

    OnDestroy {
      destroyed = true
      runCatching { context.unregisterReceiver(adapterReceiver) }
      main.post {
        stopScan()
        endLink()
      }
    }
  }

  private fun tell(event: String, body: Map<String, Any?>) {
    if (!destroyed) sendEvent(event, body)
  }

  private fun state(): String {
    val adapter = manager?.adapter
    return when {
      adapter == null || !context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE) -> "unsupported"
      PERMISSIONS.any { context.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED } -> "denied"
      !adapter.isEnabled -> "off"
      else -> "on"
    }
  }

  private val adapterReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      when (intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, BluetoothAdapter.ERROR)) {
        BluetoothAdapter.STATE_ON -> tell("onAdapter", mapOf("on" to true))
        BluetoothAdapter.STATE_TURNING_OFF, BluetoothAdapter.STATE_OFF -> {
          // Both end with Bluetooth, and Android doesn't always say so.
          scanning = false
          link?.close("off")
          tell("onAdapter", mapOf("on" to false))
        }
      }
    }
  }

  // ─── Looking for sensors ──────────────────────────────────────────────────────────────

  private val scanCallback = object : ScanCallback() {
    override fun onScanResult(callbackType: Int, result: ScanResult) = found(result)

    override fun onBatchScanResults(results: MutableList<ScanResult>) = results.forEach(::found)

    override fun onScanFailed(errorCode: Int) {
      scanning = false
      tell("onScanFailed", mapOf("code" to errorCode))
    }
  }

  private fun startScan(): String {
    val state = state()
    if (state != "on" || scanning) return state
    val scanner = manager?.adapter?.bluetoothLeScanner ?: return "off"
    reported.clear()
    val heartRate = ScanFilter.Builder().setServiceUuid(ParcelUuid(HEART_RATE)).build()
    val settings = ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build()
    scanner.startScan(listOf(heartRate), settings, scanCallback)
    scanning = true
    return state
  }

  private fun stopScan() {
    if (!scanning) return
    scanning = false
    // Throws when Bluetooth is off by now, which ended the scan as well.
    runCatching { manager?.adapter?.bluetoothLeScanner?.stopScan(scanCallback) }
  }

  /** Sensors announce themselves several times a second: told once, and again when the name comes later. */
  private fun found(result: ScanResult) {
    if (!scanning) return
    val device = result.device
    val id = device.address
    val name = result.scanRecord?.deviceName ?: nameOf(device)
    devices[id] = device
    if (id in reported && (name == null || reported[id] != null)) return
    reported[id] = name
    tell("onFound", mapOf("id" to id, "name" to name))
  }

  private fun nameOf(device: BluetoothDevice): String? = runCatching { device.name }.getOrNull()

  private fun connectedDevices(): List<Map<String, String?>> {
    if (state() != "on") return emptyList()
    return manager?.getConnectedDevices(BluetoothProfile.GATT).orEmpty().map { device ->
      devices[device.address] = device
      mapOf("id" to device.address, "name" to nameOf(device))
    }
  }

  // ─── The connection ───────────────────────────────────────────────────────────────────

  private fun connect(id: String): String {
    val state = state()
    if (state != "on") return state
    val adapter = manager?.adapter ?: return "off"
    // Looking and connecting at the same time makes both slower.
    stopScan()
    endLink()
    val device = devices[id] ?: adapter.getRemoteDevice(id)
    lateinit var opened: SensorLink
    opened = SensorLink(
      context,
      device,
      main,
      onReady = { tell("onLink", mapOf("id" to id, "state" to "ready")) },
      // Plain numbers: a byte in Kotlin is signed.
      onReading = { bytes -> tell("onReading", mapOf("id" to id, "bytes" to bytes.map { it.toInt() and 0xFF })) },
      onClosed = { why ->
        if (link === opened) link = null
        tell("onLink", mapOf("id" to id, "state" to "closed", "why" to why))
      }
    )
    link = opened
    opened.open()
    return state
  }

  private fun endLink() {
    link?.end()
    link = null
  }
}
