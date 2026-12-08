import Foundation
import UserNotifications

final class NotificationService: UNNotificationServiceExtension {
  private let lock = NSLock()
  private var handler: ((UNNotificationContent) -> Void)?
  private var content: UNMutableNotificationContent?
  private var download: URLSessionDownloadTask?

  override func didReceive(
    _ request: UNNotificationRequest,
    withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
  ) {
    guard let mutable = request.content.mutableCopy() as? UNMutableNotificationContent else {
      contentHandler(request.content)
      return
    }
    lock.lock()
    handler = contentHandler
    content = mutable
    lock.unlock()

    let info = request.content.userInfo
    let data = (info["body"] as? [String: Any]) ?? (info["data"] as? [String: Any])
    // Expo puts richContent under body._richContent in the APNs payload.
    let richContent = (data?["_richContent"] as? [String: Any])
      ?? (info["richContent"] as? [String: Any])
    let image = (richContent?["image"] as? String) ?? (data?["imageUrl"] as? String)
    guard let image, let url = URL(string: image), url.scheme?.lowercased() == "https" else {
      deliver()
      return
    }

    var imageRequest = URLRequest(url: url)
    imageRequest.timeoutInterval = 20
    download = URLSession.shared.downloadTask(with: imageRequest) { [weak self] location, response, error in
      guard let self else { return }
      guard error == nil, let location,
            let response = response as? HTTPURLResponse,
            (200..<300).contains(response.statusCode),
            response.url?.scheme?.lowercased() == "https" else {
        self.deliver()
        return
      }
      let extensions = ["image/jpeg": "jpg", "image/png": "png", "image/gif": "gif"]
      guard let mime = response.mimeType, let suffix = extensions[mime.lowercased()] else {
        self.deliver()
        return
      }
      do {
        let size = try location.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        guard size > 0 && size <= 10 * 1024 * 1024 else {
          self.deliver()
          return
        }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent("notice.\(suffix)")
        try FileManager.default.moveItem(at: location, to: file)
        let attachment = try UNNotificationAttachment(identifier: "notice-image", url: file, options: nil)
        self.deliver(attachment: attachment)
      } catch {
        self.deliver()
      }
    }
    download?.resume()
  }

  override func serviceExtensionTimeWillExpire() {
    download?.cancel()
    deliver()
  }

  // Finish exactly once, including races between expiry and the download callback.
  private func deliver(attachment: UNNotificationAttachment? = nil) {
    lock.lock()
    guard let callback = handler, let result = content else {
      lock.unlock()
      return
    }
    handler = nil
    if let attachment { result.attachments = [attachment] }
    lock.unlock()
    callback(result)
  }
}
