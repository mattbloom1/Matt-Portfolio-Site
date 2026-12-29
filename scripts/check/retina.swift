import CoreGraphics
import Foundation
let d = CGMainDisplayID()
let opts = [kCGDisplayShowDuplicateLowResolutionModes: true] as CFDictionary
let modes = (CGDisplayCopyAllDisplayModes(d, opts) as! [CGDisplayMode])
for m in modes { print(m.width, m.height, m.pixelWidth, m.pixelHeight, m.isUsableForDesktopGUI()) }
let best = modes.filter { $0.pixelWidth == 2 * $0.width && $0.isUsableForDesktopGUI() }.max { $0.width < $1.width }
if let m = best {
  var c: CGDisplayConfigRef?
  CGBeginDisplayConfiguration(&c); CGConfigureDisplayWithDisplayMode(c, d, m, nil)
  print("set", m.width, m.height, CGCompleteDisplayConfiguration(c, .permanently).rawValue)
} else { print("no retina mode") }
