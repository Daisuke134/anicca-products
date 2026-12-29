import Foundation
import OSLog
import UserNotifications

/// Captures the PostHog `notification_opened` event when the user taps a
/// remote (APNs) affirmation notification.
///
/// Server contract (T1204-1545): `apps/api/src/services/analytics/posthogCapture.js`
/// sends `notification_sent` with these property keys:
///
///   nudge_id, delivery_id, send_row_id, variant, quote_id, local_hour,
///   slot, lang, decision_source, assigned_probability, event_scope
///
/// The open event reuses the exact same keys so PostHog can join
/// sent → opened on `delivery_id` (and `slot`) with no mapping table.
/// Keys the device cannot observe are sent as `null` instead of being
/// dropped, so on a dashboard a missing key always means "app build older
/// than this tracker", never "the value was empty".
///
/// Only the identifiers that arrive in the APNs payload are used:
/// `messageId` / `deliveryId`, `quoteId`, `scheduledTime`, `deliveryDayLocal`
/// (see `apps/api/src/jobs/problemNudgeApnsSenderJob.js`). Nothing is invented:
/// a value that is not in the payload is reported as null.
///
/// T1212-0945 adds the two things a repeat-rate read needs and this tracker was
/// not sending:
///   * `template_id` — the stable identity of the notification text. The payload
///     has no usable one today (`nudge_id` is a fresh UUID per send and `quote_id`
///     is null), so it falls back to a hash of the normalized body through
///     `NotificationTemplateIdentity`. The value space is shared with the 7-day
///     no-repeat rule, so "the same template reached this person twice in a week"
///     is measurable on `notification_opened` now and on `notification_sent` as
///     soon as the sender emits the same id.
///   * `$app_version` / `$app_build` — the PostHog standard properties, which were
///     missing on every notification event (only `None` in project 327882), making
///     a build-filtered read impossible.
enum NotificationOpenedTracker {
    static let eventName = "notification_opened"

    /// Same value space as `notification_sent`, different fact: the provider
    /// accepted the push vs. the person opened it on the device.
    static let eventScope = "CLIENT_NOTIFICATION_OPENED"

    /// `notification_sent` is emitted by the manager backend (`manager`); this
    /// event is emitted by the app, so the source is stated, not reused.
    static let decisionSource = "client"

    private static let logger = Logger(subsystem: "com.anicca.ios", category: "NotificationOpened")

    // MARK: - Capture

    /// Fire-and-forget capture for a notification interaction.
    /// Safe to call for every `didReceive` response; dismissals are skipped.
    @MainActor
    static func capture(
        _ response: UNNotificationResponse,
        lang: String? = nil,
        appVersion: String? = AppConfig.appVersion,
        appBuild: String? = AppConfig.appBuild
    ) {
        let actionIdentifier = response.actionIdentifier
        guard shouldCapture(actionIdentifier: actionIdentifier) else {
            logger.debug("notification_opened skipped (dismiss)")
            return
        }

        let request = response.notification.request
        let props = properties(
            userInfo: request.content.userInfo,
            requestIdentifier: request.identifier,
            actionIdentifier: actionIdentifier,
            lang: lang ?? AppState.shared.effectiveLanguage.rawValue,
            appVersion: appVersion,
            appBuild: appBuild,
            body: request.content.body
        )
        AnalyticsManager.shared.trackPostHog(eventName, properties: props)
    }

    /// A swipe-away is not an open. Everything else (default tap, action button)
    /// means the user engaged with the notification.
    static func shouldCapture(actionIdentifier: String) -> Bool {
        actionIdentifier != UNNotificationDismissActionIdentifier
    }

    // MARK: - Pure payload builder (unit-tested without a device)

    static func properties(
        userInfo: [AnyHashable: Any],
        requestIdentifier: String = "",
        actionIdentifier: String = UNNotificationDefaultActionIdentifier,
        lang: String? = nil,
        appVersion: String? = nil,
        appBuild: String? = nil,
        body: String = ""
    ) -> [String: Any] {
        let deliveryId = nonEmpty(userInfo["deliveryId"]) ?? nonEmpty(userInfo["messageId"])
        let slot = nonEmpty(userInfo["scheduledTime"])
        let quoteId = nonEmpty(userInfo["quoteId"])
        let variant = nonEmpty(userInfo["variant"])
        let deliveryDayLocal = nonEmpty(userInfo["deliveryDayLocal"])
        let templateId = NotificationTemplateIdentity.templateId(quoteId: quoteId, body: body)

        var props: [String: Any] = [
            // Identity: delivery_id == nudge_id on the sent side (148/148 rows).
            "notification_id": orNull(deliveryId ?? nonEmpty(requestIdentifier)),
            "nudge_id": orNull(deliveryId),
            "delivery_id": orNull(deliveryId),
            // Per-device DB row id exists only server-side.
            "send_row_id": NSNull(),
            // Manager-selected variant / probability are not shipped in the payload.
            "variant": orNull(variant),
            "quote_id": orNull(quoteId),
            // T1212-0945: stable template identity for the per-person 7-day
            // repeat rate (quote id when the payload carries one, else body hash).
            "template_id": orNull(templateId),
            "local_hour": orNull(localHour(from: slot)),
            "slot": orNull(slot),
            "lang": orNull(lang.flatMap { nonEmpty($0) }),
            "decision_source": decisionSource,
            // The manager only reveals this to the sender, never to the device.
            "assigned_probability": NSNull(),
            "event_scope": eventScope,
            // Not part of notification_sent, but the local day the slot belongs to.
            "delivery_day_local": orNull(deliveryDayLocal),
            "action_identifier": actionIdentifier,
        ]
        // PostHog standard properties: the app build that emitted the event. Sent
        // explicitly because notification events had no `$app_version` at all
        // (team/metrics/NOTIF-OPENED.md data gap), which blocks version slices.
        if let appVersion = nonEmpty(appVersion) { props["$app_version"] = appVersion }
        if let appBuild = nonEmpty(appBuild) { props["$app_build"] = appBuild }
        props["$lib"] = "anicca-ios-capture"
        return props
    }

    /// "09:00" -> 9. Anything that is not a zero-padded HH:MM slot is null.
    static func localHour(from slot: String?) -> Int? {
        guard let slot, slot.count >= 2 else { return nil }
        let hourPart = slot.prefix(2)
        guard hourPart.count == 2,
              hourPart.allSatisfy({ $0.isNumber }),
              let hour = Int(hourPart),
              (0...23).contains(hour) else { return nil }
        return hour
    }

    static func nonEmpty(_ value: Any?) -> String? {
        guard let string = value as? String else { return nil }
        let trimmed = string.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }

    /// The stable template id of a delivered notification, from its payload and body.
    static func templateId(userInfo: [AnyHashable: Any], body: String) -> String? {
        NotificationTemplateIdentity.templateId(
            quoteId: nonEmpty(userInfo["quoteId"]),
            body: body
        )
    }

    private static func orNull<T>(_ value: T?) -> Any {
        guard let value else { return NSNull() }
        return value
    }
}
