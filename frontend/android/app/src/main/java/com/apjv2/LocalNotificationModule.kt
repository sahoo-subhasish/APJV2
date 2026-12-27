package com.apjv2

import android.Manifest
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import kotlin.math.abs

class LocalNotificationModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  init {
    activeContext = reactContext
  }

  override fun getName(): String = "LocalNotificationModule"

  @ReactMethod
  fun showNotification(title: String, body: String, tag: String?, dataJson: String?) {
    if (
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
      ContextCompat.checkSelfPermission(reactContext, Manifest.permission.POST_NOTIFICATIONS) !=
        PackageManager.PERMISSION_GRANTED
    ) {
      return
    }

    val channelId = "apj_hostel_alerts"
    val manager = reactContext.getSystemService(NotificationManager::class.java) ?: return

    val launchIntent =
      reactContext.packageManager.getLaunchIntentForPackage(reactContext.packageName)?.apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        if (!dataJson.isNullOrBlank()) {
          putExtra(EXTRA_NOTIFICATION_DATA, dataJson)
        }
      }

    val notificationId =
      if (!tag.isNullOrBlank()) abs(tag.hashCode()) else (System.currentTimeMillis() and 0x7fffffff).toInt()

    val pendingIntent = if (launchIntent != null) {
      PendingIntent.getActivity(
        reactContext,
        notificationId,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    } else {
      null
    }

    val accentColor = Color.parseColor("#255F94")

    val builder = NotificationCompat.Builder(reactContext, channelId)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setColor(accentColor)
      .setColorized(false)
      .setContentTitle(title)
      .setContentText(body)
      .setSubText("APJ Hall of Residency")
      .setStyle(
        NotificationCompat.BigTextStyle()
          .setBigContentTitle(title)
          .bigText(body)
          .setSummaryText("APJ Hall · OUTR")
      )
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setAutoCancel(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(true)
      .setWhen(System.currentTimeMillis())

    if (pendingIntent != null) {
      builder.setContentIntent(pendingIntent)
    }

    manager.notify(notificationId, builder.build())
  }

  @ReactMethod
  fun consumePendingNotificationData(promise: com.facebook.react.bridge.Promise) {
    val data = pendingDataJson
    pendingDataJson = null
    promise.resolve(data)
  }

  companion object {
    const val EXTRA_NOTIFICATION_DATA = "apj_notification_data"
    private const val EVENT_OPENED = "apjNotificationOpened"

    @Volatile
    private var activeContext: ReactApplicationContext? = null

    @Volatile
    private var pendingDataJson: String? = null

    fun dispatchNotificationData(dataJson: String?) {
      if (dataJson.isNullOrBlank()) return
      val ctx = activeContext
      if (ctx != null && ctx.hasActiveReactInstance()) {
        try {
          ctx
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(EVENT_OPENED, dataJson)
          return
        } catch (_: Exception) {
          // Fall through to pending queue
        }
      }
      pendingDataJson = dataJson
    }
  }
}
