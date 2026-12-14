import Foundation
import CoreGraphics
import ImageIO

let url = URL(fileURLWithPath: "../web/public/logo512.png")
guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
      let logo = CGImageSourceCreateImageAtIndex(source, 0, nil),
      let canvas = CGContext(data: nil, width: 1024, height: 1024, bitsPerComponent: 8,
                             bytesPerRow: 4096, space: CGColorSpaceCreateDeviceRGB(),
                             bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)
else { throw CocoaError(.fileReadCorruptFile) }
let rect = CGRect(x: 0, y: 0, width: 1024, height: 1024)
canvas.setFillColor(red: 1, green: 1, blue: 1, alpha: 1)
canvas.fill(rect)
canvas.interpolationQuality = .high
canvas.draw(logo, in: rect)
let output = URL(fileURLWithPath: "App/Assets.xcassets/AppIcon.appiconset/Falowen.png")
guard let image = canvas.makeImage(),
      let destination = CGImageDestinationCreateWithURL(output as CFURL, "public.png" as CFString, 1, nil)
else { throw CocoaError(.fileWriteUnknown) }
CGImageDestinationAddImage(destination, image, nil)
guard CGImageDestinationFinalize(destination) else { throw CocoaError(.fileWriteUnknown) }
