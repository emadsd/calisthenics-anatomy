package expo.modules.appexits

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Why the app's earlier runs ended, as Android recorded it (ApplicationExitInfo, Android 11 and later): the reason
 * (low memory, a crash, killed by the system or the user…), how visible the app was then, and how much memory it
 * held. A kill (SIGKILL) leaves no crash report of its own, so this is the only place its cause shows.
 *
 * JavaScript (src/lib/useExitReport.ts) decides what is new and reports it; this only reads. Never throws: on older
 * Android, or if the system won't answer, the list is empty.
 */
class AppExitsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AppExits")

    AsyncFunction("recentExits") { max: Int -> recentExits(max) }
  }

  private fun recentExits(max: Int): List<Map<String, Any?>> {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return emptyList()
    val context = appContext.reactContext?.applicationContext ?: return emptyList()
    val manager = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return emptyList()
    val exits = try {
      manager.getHistoricalProcessExitReasons(context.packageName, 0, max.coerceIn(1, 16))
    } catch (e: Exception) {
      return emptyList()
    }
    return exits.map { e ->
      mapOf(
        "timestamp" to e.timestamp.toDouble(),
        "reason" to e.reason,
        "status" to e.status,
        "importance" to e.importance,
        "pssKb" to e.pss.toDouble(),
        "rssKb" to e.rss.toDouble(),
        "description" to e.description,
        "processName" to e.processName,
      )
    }
  }
}
