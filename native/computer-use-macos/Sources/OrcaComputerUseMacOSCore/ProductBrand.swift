import Foundation

/// The product name shown by this helper. build-computer-macos.mjs writes it into Info.plist from
/// src/shared/branding/brand.json, so a rename needs no Swift change.
public enum ProductBrand {
    public static let name: String = {
        if let value = Bundle.main.object(forInfoDictionaryKey: "OrcaProductName") as? String,
           !value.isEmpty {
            return value
        }
        if let display = Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String {
            let trimmed = display.replacingOccurrences(of: " Computer Use", with: "")
            if !trimmed.isEmpty {
                return trimmed
            }
        }
        return "This app"
    }()

    /// The helper's visible name, e.g. in System Settings and its permission window.
    public static var helperName: String { "\(name) Computer Use" }
}
