package test.watch;

import android.app.Notification;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;

/** Writes every notification of the app to the log, the way a watch's own app gets them. */
public class Listener extends NotificationListenerService {
  static final String APP = "com.calisthenicsanatomy.app";
  static volatile Listener self;

  @Override
  public void onListenerConnected() {
    self = this;
    Log.i("WATCH", "listening");
  }

  static String title(StatusBarNotification s) {
    return String.valueOf(s.getNotification().extras.getCharSequence(Notification.EXTRA_TITLE));
  }

  @Override
  public void onNotificationPosted(StatusBarNotification s, RankingMap ranks) {
    if (!APP.equals(s.getPackageName())) return;
    Notification n = s.getNotification();
    Ranking r = new Ranking();
    ranks.getRanking(s.getKey(), r);
    StringBuilder buttons = new StringBuilder();
    if (n.actions != null) for (Notification.Action a : n.actions) buttons.append(buttons.length() > 0 ? "," : "").append(a.title);
    Log.i("WATCH", "posted|" + title(s) + "|" + n.extras.getCharSequence(Notification.EXTRA_TEXT) + "|" + buttons
        + "|importance=" + r.getImportance() + "|ongoing=" + s.isOngoing() + "|summary=" + ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0)
        + "|alertOnce=" + ((n.flags & Notification.FLAG_ONLY_ALERT_ONCE) != 0) + "|visibility=" + n.visibility + "|channel=" + n.getChannelId() + "|icon=" + n.getSmallIcon());
  }

  @Override
  public void onNotificationRemoved(StatusBarNotification s) {
    if (APP.equals(s.getPackageName())) Log.i("WATCH", "removed|" + title(s));
  }
}
