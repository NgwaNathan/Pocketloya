import AppIntents
import UIKit

/// App Intent that lets Siri handle "Ask Pocket Loya [question]".
/// Opens the app with the query passed via deep link so React Native
/// can immediately start processing the AI response.
@available(iOS 16.0, *)
struct AskPocketLoyaIntent: AppIntent {
  static var title: LocalizedStringResource = "Ask Pocket Loya"
  static var description = IntentDescription("Ask a legal question to Pocket Loya AI")
  static var openAppWhenRun: Bool = true

  @Parameter(title: "Question", requestValueDialog: "What legal question do you want to ask?")
  var question: String

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let encoded = question.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
    let url = URL(string: "pocketloya://ask?q=\(encoded)")!

    await MainActor.run {
      UIApplication.shared.open(url)
    }

    return .result(dialog: "Opening Pocket Loya with your question...")
  }
}
