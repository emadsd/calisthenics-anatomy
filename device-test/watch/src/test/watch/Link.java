package test.watch;

import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/**
 * A watch's own app stays connected to its watch.
 * adb shell am broadcast -n test.watch/.Link -a test.watch.LINK --es address C0:FF:EE:00:00:01   (--ez on false: hangs up)
 */
public class Link extends BroadcastReceiver {
  static BluetoothGatt gatt;

  @Override
  public void onReceive(Context context, Intent intent) {
    if (gatt != null) {
      gatt.disconnect();
      gatt.close();
      gatt = null;
    }
    if (!intent.getBooleanExtra("on", true)) return;
    BluetoothDevice watch = context.getSystemService(BluetoothManager.class).getAdapter()
        .getRemoteLeDevice(intent.getStringExtra("address"), BluetoothDevice.ADDRESS_TYPE_RANDOM);
    gatt = watch.connectGatt(context.getApplicationContext(), false, new BluetoothGattCallback() {
      @Override
      public void onConnectionStateChange(BluetoothGatt g, int status, int state) {
        Log.i("WATCH", "link|" + (state == BluetoothGatt.STATE_CONNECTED ? "connected" : "closed") + "|" + status);
      }
    }, BluetoothDevice.TRANSPORT_LE);
  }
}
