// File: Views/Settings/SettingsView.swift
// SCR-009: Settings with notifications toggle + Upgrade → PaywallView navigation
// UX_SPEC §7: toggle_notifications, input_age_settings, btn_upgrade

import SwiftUI
import SwiftData

struct SettingsView: View {
    @Environment(\.modelContext) private var modelContext
    @Query private var profiles: [UserProfile]
    @Environment(SubscriptionService.self) private var subscriptionService
    @AppStorage("notificationsEnabled") private var notificationsEnabled = false
    @State private var showPaywall = false

    var body: some View {
        NavigationStack {
            Form {
                if let profile = profiles.first {
                    Section("Profile") {
                        Stepper("Age: \(profile.age)", value: Bindable(profile).age, in: 10...80)
                            .accessibilityIdentifier("input_age_settings")
                        Stepper("Weekly Goal: \(profile.weeklyGoalMinutes) min",
                                value: Bindable(profile).weeklyGoalMinutes, in: 30...600, step: 30)
                            .accessibilityIdentifier("settings_weekly_goal_stepper")
                    }
                }
                Section("Notifications") {
                    Toggle("Daily Reminders", isOn: $notificationsEnabled)
                        .tint(.brandPrimary)
                        .accessibilityIdentifier("toggle_notifications")
                        .onChange(of: notificationsEnabled) { _, enabled in
                            Task {
                                if enabled {
                                    let granted = await NotificationService.shared.requestPermission()
                                    if granted {
                                        await NotificationService.shared.scheduleDailyReminder()
                                    } else {
                                        notificationsEnabled = false
                                    }
                                } else {
                                    NotificationService.shared.cancelDailyReminder()
                                }
                            }
                        }
                }
                if !subscriptionService.isPremium {
                    Section {
                        Button("Upgrade to Premium") { showPaywall = true }
                            .accessibilityIdentifier("btn_upgrade")
                    }
                }
                Section("Health Information") {
                    NavigationLink("Sources & Medical Disclaimer") { SourcesView() }
                        .accessibilityIdentifier("btn_sources")
                }
                Section {
                    if let privacyURL = URL(string: "https://aniccaai.com/privacy") {
                        Link("Privacy Policy", destination: privacyURL)
                            .foregroundStyle(Color.brandPrimary)
                    }
                    if let termsURL = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/") {
                        Link("Terms of Use", destination: termsURL)
                            .foregroundStyle(Color.brandPrimary)
                    }
                }
            }
            .navigationTitle("Settings")
            .sheet(isPresented: $showPaywall) {
                PaywallView(subscriptionService: subscriptionService)
            }
        }
        .accessibilityIdentifier("screen_settings")
    }
}

struct SourcesView: View {
    private let sources: [(String, String, String)] = [
        ("Zone 2 heart rate (180 Formula)", "Maffetone, P. The MAF 180 Formula.", "https://philmaffetone.com/180-formula/"),
        ("Weekly activity goal (150 min/week)", "WHO guidelines on physical activity and sedentary behaviour (2020).", "https://www.who.int/publications/i/item/9789240015128"),
        ("Target heart rate zones", "American Heart Association. Target Heart Rates Chart.", "https://www.heart.org/en/healthy-living/fitness/fitness-basics/target-heart-rates")
    ]
    var body: some View {
        List {
            Section {
                Text("Zone2Daily estimates your Zone 2 heart rate range from your age. These are general estimates, not medical advice. Talk to a doctor before starting a new exercise program, especially if you have a heart condition or take medication that affects heart rate.")
                    .font(.footnote)
            }
            Section("Sources") {
                ForEach(sources, id: \.0) { item in
                    if let url = URL(string: item.2) {
                        Link(destination: url) {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(item.0).font(.subheadline.bold())
                                Text(item.1).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
        }
        .navigationTitle("Sources")
        .accessibilityIdentifier("screen_sources")
    }
}
