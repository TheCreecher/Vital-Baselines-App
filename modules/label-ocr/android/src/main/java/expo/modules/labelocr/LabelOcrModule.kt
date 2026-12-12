package expo.modules.labelocr

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class LabelOcrModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LabelOcr")

    AsyncFunction("recognize") { uri: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) {
        promise.reject(CodedException("ERR_NO_CONTEXT", "The app is not ready to read photos yet.", null))
      } else {
        read(context, uri, promise)
      }
    }
  }

  private fun read(context: android.content.Context, uri: String, promise: Promise) {
    val parsed = if (uri.startsWith("/")) Uri.fromFile(File(uri)) else Uri.parse(uri)
    val image = try {
      InputImage.fromFilePath(context, parsed)
    } catch (e: Exception) {
      null
    }
    if (image == null) {
      promise.reject(CodedException("ERR_IMAGE", "The photo could not be opened.", null))
      return
    }
    val w = image.width.toDouble().coerceAtLeast(1.0)
    val h = image.height.toDouble().coerceAtLeast(1.0)
    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    recognizer.process(image)
      .addOnSuccessListener { result ->
        val lines = mutableListOf<Map<String, Any>>()
        for (block in result.textBlocks) {
          for (line in block.lines) {
            val box = line.boundingBox
            if (box != null) {
              lines.add(
                mapOf(
                  "text" to line.text,
                  "confidence" to line.confidence.toDouble(),
                  "angle" to line.angle.toDouble(),
                  "x" to box.left / w,
                  "y" to box.top / h,
                  "width" to box.width() / w,
                  "height" to box.height() / h
                )
              )
            }
          }
        }
        recognizer.close()
        promise.resolve(mapOf("width" to w, "height" to h, "lines" to lines))
      }
      .addOnFailureListener { e ->
        recognizer.close()
        promise.reject(CodedException("ERR_OCR", "The text on the photo could not be read.", e))
      }
  }
}
