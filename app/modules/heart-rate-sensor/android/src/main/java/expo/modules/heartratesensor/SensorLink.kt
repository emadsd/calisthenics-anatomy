package expo.modules.heartratesensor

import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothProfile
import android.bluetooth.BluetoothStatusCodes
import android.content.Context
import android.os.Build
import android.os.Handler
import java.util.UUID

private fun assigned(id: String): UUID = UUID.fromString("0000$id-0000-1000-8000-00805f9b34fb")

/** The Bluetooth SIG's Heart Rate service, its measurement, and the switch that turns a characteristic's updates on. */
internal val HEART_RATE: UUID = assigned("180d")
private val MEASUREMENT: UUID = assigned("2a37")
private val CLIENT_CONFIG: UUID = assigned("2902")

/** Connecting, finding the service and switching updates on together; a phone's own limit for connecting is 30 s. */
private const val SETUP_MS = 25_000L

/** How long a sensor gets to confirm that it stopped sending. */
private const val GOODBYE_MS = 600L

/**
 * One connection to a sensor: connect → find the heart-rate measurement → switch its updates on → readings, until it
 * closes. `onClosed` is called once, and not at all after [end]. Lives on the main thread: Android calls back on a
 * thread of its own, so every callback is handed over first.
 */
@SuppressLint("MissingPermission") // The module checks the permissions before it makes one.
internal class SensorLink(
  private val context: Context,
  private val device: BluetoothDevice,
  private val main: Handler,
  private val onReady: () -> Unit,
  private val onReading: (ByteArray) -> Unit,
  private val onClosed: (why: String) -> Unit
) : BluetoothGattCallback() {
  private var gatt: BluetoothGatt? = null
  private var updates: BluetoothGattDescriptor? = null
  private var ready = false
  private var ending = false
  private var closed = false

  private val giveUp = Runnable { outOfTime() }
  private val goodbye = Runnable { close(null) }

  fun open() {
    main.postDelayed(giveUp, SETUP_MS)
    gatt = device.connectGatt(context, false, this, BluetoothDevice.TRANSPORT_LE)
    if (gatt == null) close("failed")
  }

  /**
   * Ends it on purpose. The sensor is told to stop sending first: closing alone isn't enough when the phone stays
   * connected to it for another app, as it does with a watch and the watch's own app.
   */
  fun end() {
    if (closed || ending) return
    ending = true
    main.removeCallbacks(giveUp)
    val g = gatt
    val switch = updates
    if (!ready || g == null || switch == null || !write(g, switch, on = false)) return close(null)
    main.postDelayed(goodbye, GOODBYE_MS)
  }

  /** Ends it at once, e.g. when Bluetooth was switched off. */
  fun close(why: String?) {
    if (closed) return
    closed = true
    main.removeCallbacks(giveUp)
    main.removeCallbacks(goodbye)
    gatt?.let {
      runCatching { it.disconnect() }
      runCatching { it.close() }
    }
    gatt = null
    if (why != null && !ending) onClosed(why)
  }

  private fun outOfTime() {
    // The phone is asking the user to pair: that takes as long as it takes.
    if (runCatching { device.bondState }.getOrNull() == BluetoothDevice.BOND_BONDING) main.postDelayed(giveUp, SETUP_MS)
    else close("timeout")
  }

  /** Runs a callback's work on the main thread, unless this connection is over by then. */
  private fun onMain(from: BluetoothGatt, work: () -> Unit) {
    main.post { if (!closed && from === gatt) work() }
  }

  override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) = onMain(gatt) {
    if (newState == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS) {
      if (!ready && !gatt.discoverServices()) close("failed")
    } else if (newState == BluetoothProfile.STATE_DISCONNECTED || status != BluetoothGatt.GATT_SUCCESS) {
      close(if (ready) "lost" else "failed")
    }
  }

  override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) = onMain(gatt) {
    if (ready || ending) return@onMain
    val measurement = gatt.getService(HEART_RATE)?.getCharacteristic(MEASUREMENT)
    val switch = measurement?.getDescriptor(CLIENT_CONFIG)
    when {
      status != BluetoothGatt.GATT_SUCCESS -> close("failed")
      measurement == null || switch == null -> close("no heart rate")
      !gatt.setCharacteristicNotification(measurement, true) || !write(gatt, switch, on = true) -> close("failed")
      else -> updates = switch
    }
  }

  override fun onDescriptorWrite(gatt: BluetoothGatt, descriptor: BluetoothGattDescriptor, status: Int) = onMain(gatt) {
    when {
      descriptor.uuid != CLIENT_CONFIG -> Unit
      ending -> close(null)
      status != BluetoothGatt.GATT_SUCCESS -> close("refused")
      else -> {
        ready = true
        main.removeCallbacks(giveUp)
        onReady()
      }
    }
  }

  // Android 13 and later hand the value over; before that it sits in the characteristic, and the next one replaces it.
  override fun onCharacteristicChanged(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, value: ByteArray) =
    received(gatt, characteristic, value)

  @Deprecated("Android 12 and earlier")
  @Suppress("DEPRECATION")
  override fun onCharacteristicChanged(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) characteristic.value?.let { received(gatt, characteristic, it) }
  }

  private fun received(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, value: ByteArray) {
    if (characteristic.uuid != MEASUREMENT) return
    val copy = value.copyOf()
    onMain(gatt) { if (!ending) onReading(copy) }
  }

  private fun write(gatt: BluetoothGatt, switch: BluetoothGattDescriptor, on: Boolean): Boolean {
    val value = if (on) BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE else BluetoothGattDescriptor.DISABLE_NOTIFICATION_VALUE
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      gatt.writeDescriptor(switch, value) == BluetoothStatusCodes.SUCCESS
    } else {
      @Suppress("DEPRECATION")
      switch.setValue(value) && gatt.writeDescriptor(switch)
    }
  }
}
