import SwiftUI

struct SettingsView: View {
    @StateObject private var viewModel: SettingsViewModel
    @Environment(\.dismiss) private var dismiss

    init(subscriptionService: SubscriptionServiceProtocol) {
        _viewModel = StateObject(wrappedValue: SettingsViewModel(
            subscriptionService: subscriptionService
        ))
    }

    init(viewModel: SettingsViewModel) {
        _viewModel = StateObject(wrappedValue: viewModel)
    }

    var body: some View {
        NavigationView {
            List {
                timerSection
                notificationsSection
                accountSection
                aboutSection
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Done") {
                        dismiss()
                    }
                    .accessibilityIdentifier(AccessibilityID.settingsDoneButton)
                }
            }
            .sheet(isPresented: $viewModel.showPaywall) {
                PaywallView(
                    subscriptionService: viewModel.subscriptionService,
                    onDismiss: { viewModel.showPaywall = false },
                    onPurchaseCompleted: {
                        viewModel.showPaywall = false
                        Task { await viewModel.checkSubscriptionStatus() }
                    }
                )
            }
            .task {
                await viewModel.checkSubscriptionStatus()
            }
        }
        .accessibilityIdentifier(AccessibilityID.settingsView)
    }

    private var timerSection: some View {
        Section {
            if viewModel.isPro {
                Picker(selection: $viewModel.timerIntervalMinutes) {
                    ForEach([10, 15, 20, 30, 45, 60], id: \.self) { Text("\($0)m").tag($0) }
                } label: {
                    Label("Interval", systemImage: "clock.fill")
                }
                .accessibilityIdentifier(AccessibilityID.settingsIntervalRow)

                Toggle(isOn: $viewModel.scheduleEnabled) {
                    Label("Schedule", systemImage: "calendar")
                }
                .accessibilityIdentifier(AccessibilityID.settingsScheduleRow)
                if viewModel.scheduleEnabled {
                    Picker("Start", selection: $viewModel.scheduleStartHour) {
                        ForEach(0..<24, id: \.self) { Text(String(format: "%02d:00", $0)).tag($0) }
                    }
                    Picker("End", selection: $viewModel.scheduleEndHour) {
                        ForEach(0..<24, id: \.self) { Text(String(format: "%02d:00", $0)).tag($0) }
                    }
                }
            } else {
                lockedRow(title: "Interval", icon: "clock.fill", value: "\(viewModel.timerIntervalMinutes)m")
                    .accessibilityIdentifier(AccessibilityID.settingsIntervalRow)
                lockedRow(title: "Schedule", icon: "calendar", value: viewModel.scheduleEnabled ? "On" : "Off")
                    .accessibilityIdentifier(AccessibilityID.settingsScheduleRow)
            }
        } header: {
            Text("Timer")
        } footer: {
            if viewModel.isPro {
                Text("Interval changes apply the next time you start a session. Schedule limits break reminders to the hours you choose.")
            }
        }
    }

    private func lockedRow(title: String, icon: String, value: String) -> some View {
        Button {
            viewModel.openPaywall()
        } label: {
            HStack {
                Label(title, systemImage: icon)
                Spacer()
                Text(value)
                    .foregroundStyle(AppColors.textSecondary)
                Image(systemName: "lock.fill")
                    .foregroundStyle(AppColors.textTertiary)
                    .font(.caption)
            }
        }
    }

    private var notificationsSection: some View {
        Section("Notifications") {
            Toggle(isOn: $viewModel.notificationsEnabled) {
                Label("Enabled", systemImage: "bell.fill")
            }
            .accessibilityIdentifier(AccessibilityID.settingsNotificationsToggle)
        }
    }

    private var accountSection: some View {
        Section("Account") {
            Button {
                viewModel.openPaywall()
            } label: {
                HStack {
                    Label("Upgrade to Pro", systemImage: "crown.fill")
                        .foregroundStyle(AppColors.brandPrimary)
                    Spacer()
                    Image(systemName: "chevron.right")
                        .foregroundStyle(AppColors.textTertiary)
                }
            }
            .accessibilityIdentifier(AccessibilityID.settingsUpgradeButton)

            Button {
                Task {
                    await viewModel.restorePurchases()
                }
            } label: {
                HStack {
                    Label("Restore Purchases", systemImage: "arrow.clockwise")
                    if viewModel.isRestoring {
                        Spacer()
                        ProgressView()
                    }
                }
            }
            .disabled(viewModel.isRestoring)
            .accessibilityIdentifier(AccessibilityID.settingsRestoreButton)
        }
    }

    private var aboutSection: some View {
        Section("About") {
            if let url = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/") {
                Link("Terms of Use (EULA)", destination: url)
            }

            if let url = viewModel.privacyPolicyURL {
                Link(destination: url) {
                    HStack {
                        Label("Privacy Policy", systemImage: "hand.raised.fill")
                        Spacer()
                        Image(systemName: "arrow.up.right.square")
                            .foregroundStyle(AppColors.textTertiary)
                    }
                }
                .accessibilityIdentifier(AccessibilityID.settingsPrivacyLink)
            }

            HStack {
                Text("Version")
                Spacer()
                Text(Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0")
                    .foregroundStyle(AppColors.textSecondary)
            }
        }
    }
}
