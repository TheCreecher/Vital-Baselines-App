import ExpoModulesCore
import Vision
import ImageIO

public class LabelOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LabelOcr")

    AsyncFunction("recognize") { (uri: String, promise: Promise) in
      DispatchQueue.global(qos: .userInitiated).async {
        let url: URL = uri.hasPrefix("/") ? URL(fileURLWithPath: uri) : (URL(string: uri) ?? URL(fileURLWithPath: uri))
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let cgImage = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
          promise.reject("ERR_IMAGE", "The photo could not be opened.")
          return
        }
        let width = Double(cgImage.width)
        let height = Double(cgImage.height)
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = false
        let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
        do {
          try handler.perform([request])
        } catch {
          promise.reject("ERR_OCR", "The text on the photo could not be read.")
          return
        }
        var lines: [[String: Any]] = []
        for observation in request.results ?? [] {
          guard let best = observation.topCandidates(1).first else { continue }
          let box = observation.boundingBox
          let dx = Double(observation.topRight.x - observation.topLeft.x) * width
          let dy = Double(observation.topRight.y - observation.topLeft.y) * height
          // Vision's y axis points up; the app's points down.
          let angle = -atan2(dy, dx) * 180.0 / Double.pi
          lines.append([
            "text": best.string,
            "confidence": Double(best.confidence),
            "angle": angle,
            "x": Double(box.minX),
            "y": Double(1.0 - box.maxY),
            "width": Double(box.width),
            "height": Double(box.height)
          ])
        }
        promise.resolve(["width": width, "height": height, "lines": lines])
      }
    }
  }
}
