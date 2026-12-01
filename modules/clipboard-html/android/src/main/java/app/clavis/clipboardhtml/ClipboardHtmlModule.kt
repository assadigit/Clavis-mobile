package app.clavis.clipboardhtml

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.PersistableBundle
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * modules/clipboard-html — the ONE local native module (D31/D41).
 *
 * Write-only by design (no reads, no paste observation, no other methods):
 *  - write(text, html?, sensitive?, autoClearMs?) — sets the clipboard.
 *    `sensitive` sets ClipDescription.EXTRA_IS_SENSITIVE (hides the
 *    Android 13+ clipboard preview and excludes it from history where
 *    honored — the SC-10 fail-closed rule is enforced by the caller, which
 *    only asks after the store's §5.2 privacy verdict);
 *    `html` is the rich-text flavor (ClipData.newHtmlText carries
 *    text/html + the plain-text fallback — desktop D§57 parity);
 *    `autoClearMs` schedules a NATIVE clear (D19: every copy clears 60 s
 *    later; JS timers die with backgrounding, the clear must not).
 *  - clear() — immediate clear (an empty clip; clearPrimaryClip() is a
 *    no-op on some OEMs, an empty clip reliably replaces the content).
 *
 * The minSdk floor is 33 (D60) so EXTRA_IS_SENSITIVE (an API 33 constant)
 * needs no legacy branch.
 */
class ClipboardHtmlModule : Module() {
  private val mainHandler = Handler(Looper.getMainLooper())
  private var pendingClear: Runnable? = null

  override fun definition() = ModuleDefinition {
    Name("ClipboardHtml")

    Function("write") { text: String, html: String?, sensitive: Boolean, autoClearMs: Double? ->
      writeClip(text, html, sensitive, autoClearMs)
    }

    Function("clear") {
      clearClip()
    }
  }

  private fun writeClip(text: String, html: String?, sensitive: Boolean, autoClearMs: Double?): Boolean {
    val context = appContext.reactContext ?: return false
    val clipboard =
      context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return false
    return try {
      val label = "Clavis"
      val clip =
        if (html != null) {
          ClipData.newHtmlText(label, text, html)
        } else {
          ClipData.newPlainText(label, text)
        }
      if (sensitive) {
        clip.description.extras = PersistableBundle().apply {
          putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
        }
      }
      clipboard.setPrimaryClip(clip)

      // D19: one clear scheduled at a time — a newer copy replaces the
      // older copy's pending clear (its content is already gone anyway).
      pendingClear?.let { mainHandler.removeCallbacks(it) }
      if (autoClearMs != null && autoClearMs > 0.0) {
        val clear = Runnable {
          pendingClear = null
          try {
            clipboard.setPrimaryClip(ClipData.newPlainText("", ""))
          } catch (_: Exception) {
            // The process may hold no clipboard service then; the next
            // copy reschedules. Nothing to surface — the value is gone.
          }
        }
        pendingClear = clear
        mainHandler.postDelayed(clear, autoClearMs.toLong())
      }
      true
    } catch (_: Exception) {
      // Fail closed: the caller reports copied=false (never a phantom
      // success with an unprotected secret, SC-10).
      false
    }
  }

  private fun clearClip() {
    val context = appContext.reactContext ?: return
    val clipboard =
      context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager ?: return
    pendingClear?.let { mainHandler.removeCallbacks(it) }
    pendingClear = null
    try {
      clipboard.setPrimaryClip(ClipData.newPlainText("", ""))
    } catch (_: Exception) {
      // Best-effort immediate clear.
    }
  }
}
