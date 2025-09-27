package com.venkysanju246.mobilesolutionsapp

import android.app.Application
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.soloader.SoLoader
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ReactNativeHostWrapper
import com.facebook.react.PackageList

class MainApplication : Application(), ReactApplication {

  // base host object (we create it first so PackageList(this) works)
  private val baseReactNativeHost: ReactNativeHost = object : ReactNativeHost(/* application */ this) {
    override fun getUseDeveloperSupport(): Boolean {
      return BuildConfig.DEBUG
    }

    override fun getPackages(): List<ReactPackage> {
      // 'this' here refers to the ReactNativeHost instance
      return PackageList(this).packages
    }

    override fun getJSMainModuleName(): String {
      return "index"
    }
  }

  // Expo wrapper around the host
  override val reactNativeHost: ReactNativeHost = ReactNativeHostWrapper(this, baseReactNativeHost)

  override fun onCreate() {
    super.onCreate()
    SoLoader.init(this, /* native exopackage */ false)
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }
}
