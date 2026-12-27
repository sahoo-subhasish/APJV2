package com.apjv2

import android.content.Intent
import com.reactnativenavigation.NavigationActivity

class MainActivity : NavigationActivity() {
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    val payload = intent.getStringExtra(LocalNotificationModule.EXTRA_NOTIFICATION_DATA)
    if (!payload.isNullOrBlank()) {
      intent.removeExtra(LocalNotificationModule.EXTRA_NOTIFICATION_DATA)
      LocalNotificationModule.dispatchNotificationData(payload)
    }
  }
}
