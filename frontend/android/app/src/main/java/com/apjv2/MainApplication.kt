package com.apjv2

import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactHost
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.reactnativenavigation.NavigationApplication

class MainApplication : NavigationApplication() {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages.apply {
        add(LocalNotificationPackage())
      },
    )
  }

  override fun onCreate() {
    super.onCreate()
    createHostelNotificationChannel()
  }

  /**
   * Creates the default FCM notification channel with a distinct 3-pulse
   * vibration pattern so background and killed-state pushes vibrate properly.
   */
  private fun createHostelNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channelId = "apj_hostel_alerts"
      val channelName = "APJ Hostel Alerts"
      val channel = NotificationChannel(
        channelId,
        channelName,
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Alerts for APJ Hall notices and live meal timings"
        enableVibration(true)
        vibrationPattern = longArrayOf(0L, 1000L)
      }

      val manager = getSystemService(NotificationManager::class.java)
      manager?.createNotificationChannel(channel)
    }
  }
}
