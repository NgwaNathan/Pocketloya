import AppIntents

/// Registers Siri phrases that automatically work without user setup.
/// Siri will prompt the user for the question after the trigger phrase.
@available(iOS 16.4, *)
struct PocketLoyaShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: AskPocketLoyaIntent(),
      phrases: [
        "Ask \(.applicationName) a question",
        "Ask \(.applicationName) for help",
        "Talk to \(.applicationName)",
        "Hey \(.applicationName)",
        "Demande à \(.applicationName)",
        "Parle à \(.applicationName)",
      ],
      shortTitle: "Ask Pocket Loya",
      systemImageName: "scale.3d"
    )
  }
}
