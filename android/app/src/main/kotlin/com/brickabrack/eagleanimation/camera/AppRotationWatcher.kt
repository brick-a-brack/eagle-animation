package com.brickabrack.eagleanimation.camera

import android.app.Activity
import android.content.Context
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.Display
import android.view.OrientationEventListener
import android.view.Surface
import com.brickfilms.toucancameraserver.CameraServerService

// Feeds the camera server the rotation the app is displayed in, so the live view and
// the stills turn exactly when the UI does (the accelerometer disagreed on shakes, #807).
object AppRotationWatcher {

    private const val TAG = "ToucanCameraServer"

    private const val UNKNOWN = OrientationEventListener.ORIENTATION_UNKNOWN

    private val mainHandler = Handler(Looper.getMainLooper())

    // Kept while the app is off screen: the camera stays framed like the app last was.
    private var degrees = UNKNOWN

    private var isServerUp = false

    private var activity: Activity? = null

    private var displayManager: DisplayManager? = null

    // A 180 degree flip changes no configuration, so only the display reports it.
    private val displayListener = object : DisplayManager.DisplayListener {
        override fun onDisplayChanged(displayId: Int) {
            if (displayId == displayOf(activity)?.displayId) refresh()
        }

        override fun onDisplayAdded(displayId: Int) = Unit

        override fun onDisplayRemoved(displayId: Int) = Unit
    }

    // The activity is on screen: its display rotation becomes the camera's.
    fun attach(activity: Activity) = onMainThread {
        if (this.activity === activity) return@onMainThread
        detachListener()
        this.activity = activity
        displayManager = (activity.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager).also {
            it.registerDisplayListener(displayListener, mainHandler)
        }
        refresh()
    }

    fun detach(activity: Activity) = onMainThread {
        if (this.activity === activity) detachListener()
    }

    // A server just came up, in process or in the service: it starts from the app's rotation.
    fun start() = onMainThread {
        isServerUp = true
        Log.d(TAG, "Reporting app rotation $degrees to the camera server")
        CameraServerService.setDeviceRotation(degrees)
    }

    // The server is going down: the native side must forget the rotation too.
    fun stop() = onMainThread {
        isServerUp = false
        Log.d(TAG, "Clearing the rotation reported to the camera server")
        CameraServerService.setDeviceRotation(UNKNOWN)
    }

    private fun refresh() {
        val rotation = displayOf(activity)?.rotation ?: return
        // Surface.ROTATION_* turns the opposite way to the degrees the server expects.
        val next = when (rotation) {
            Surface.ROTATION_90 -> 270
            Surface.ROTATION_180 -> 180
            Surface.ROTATION_270 -> 90
            else -> 0
        }
        if (next == degrees) return
        degrees = next
        if (isServerUp) {
            Log.d(TAG, "Reporting app rotation $next to the camera server")
            CameraServerService.setDeviceRotation(next)
        }
    }

    private fun detachListener() {
        displayManager?.unregisterDisplayListener(displayListener)
        displayManager = null
        activity = null
    }

    @Suppress("DEPRECATION")
    private fun displayOf(activity: Activity?): Display? = when {
        activity == null -> null
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.R -> activity.display
        else -> activity.windowManager.defaultDisplay
    }

    private fun onMainThread(block: () -> Unit) {
        if (Looper.myLooper() == Looper.getMainLooper()) block() else mainHandler.post(block)
    }
}
