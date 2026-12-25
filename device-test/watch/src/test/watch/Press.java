package test.watch;

import android.app.Notification;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.service.notification.StatusBarNotification;
import android.util.Log;

/** adb shell am broadcast -n test.watch/.Press -a test.watch.PRESS --es button Done */
public class Press extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    String button = intent.getStringExtra("button");
    Listener l = Listener.self;
    if (l == null) {
      Log.i("WATCH", "not listening");
      return;
    }
    for (StatusBarNotification s : l.getActiveNotifications()) {
      Notification n = s.getNotification();
      if (!Listener.APP.equals(s.getPackageName()) || n.actions == null) continue;
      for (Notification.Action a : n.actions) {
        if (!button.contentEquals(a.title)) continue;
        try {
          a.actionIntent.send();
          Log.i("WATCH", "pressed|" + Listener.title(s) + "|" + button);
        } catch (Exception e) {
          Log.i("WATCH", "failed|" + button + "|" + e);
        }
        return;
      }
    }
    Log.i("WATCH", "no button|" + button);
  }
}
