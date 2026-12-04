import SwiftUI

// チャット1画面(タブなし)。今日のひとこと・ゴール・ツインの学びはすべてチャット内カード。
struct ChatView: View {
    @Environment(OnboardingState.self) private var state
    @State private var draft = ""

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Image(systemName: "line.3.horizontal").foregroundStyle(Theme.ink)
                Spacer()
                Label("1", systemImage: "flame.fill")
                    .font(.subheadline.bold())
                    .foregroundStyle(Theme.accent)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)

            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    bubble(L10n.t("はじめまして、\(state.name)! わたしがアニッチャだよ。ここがホーム。話したいときは、いつでもここに来てね",
                                  "Hi \(state.name)! I am Anicca. This is home. Come talk here anytime"))
                        .accessibilityIdentifier("v13-chat-first-message")

                    VStack(alignment: .leading, spacing: 4) {
                        Text(L10n.t("今日のひとこと", "Word of the day")).font(.caption).opacity(0.8)
                        Text(L10n.t("はじめましての日。よく来てくれたね。", "Day one. So glad you came."))
                            .font(.body)
                    }
                    .foregroundStyle(.white)
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(LinearGradient(colors: [Color(red: 0.20, green: 0.33, blue: 0.55), Color(red: 0.48, green: 0.63, blue: 0.82)], startPoint: .topLeading, endPoint: .bottomTrailing))
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                    card(title: L10n.t("今日のゴール", "Today")) {
                        goalRow(L10n.t("布団から出る", "Get out of bed"))
                        goalRow(L10n.t("水を飲む", "Drink water"))
                    }

                    card(title: L10n.t("ツインが学んだこと", "What your twin learned")) {
                        Text("・\(L10n.t("目標", "Goal")): \(state.goal.isEmpty ? L10n.t("まだひみつ", "a secret for now") : state.goal)")
                        Text("・\(L10n.t("ねむり", "Sleep")): \(state.sleepTitle ?? "--")")
                    }

                    Image("canonical")
                        .resizable().scaledToFit().frame(height: 160)
                        .frame(maxWidth: .infinity)
                        .padding(.top, 12)
                }
                .padding(.horizontal, 16)
            }

            HStack(spacing: 8) {
                TextField(L10n.t("アニッチャに返事を書く", "Message Anicca"), text: $draft)
                    .padding(12)
                    .background(Theme.card)
                    .clipShape(RoundedRectangle(cornerRadius: 20))
                    .shadow(color: .black.opacity(0.06), radius: 4, y: 2)
                    .accessibilityIdentifier("v13-chat-input")
                Button { draft = "" } label: {
                    Image(systemName: "arrow.up")
                        .font(.body.bold())
                        .foregroundStyle(.white)
                        .frame(width: 44, height: 44)
                        .background(Theme.green)
                        .clipShape(Circle())
                }
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
        }
        .background(Theme.bg.ignoresSafeArea())
    }

    private func bubble(_ text: String) -> some View {
        HStack(alignment: .top, spacing: 8) {
            Image("happy").resizable().scaledToFit().frame(width: 34, height: 34)
                .background(Theme.green.opacity(0.2)).clipShape(Circle())
            Text(text)
                .font(.body)
                .padding(12)
                .background(Theme.card)
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .shadow(color: .black.opacity(0.05), radius: 3, y: 2)
        }
    }

    private func card<Content: View>(title: String, @ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.caption).foregroundStyle(Theme.grey)
            content().font(.subheadline)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card)
        .clipShape(RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.05), radius: 3, y: 2)
    }

    private func goalRow(_ text: String) -> some View {
        HStack(spacing: 10) {
            Circle().stroke(Theme.green, lineWidth: 2).frame(width: 22, height: 22)
            Text(text)
            Spacer()
        }
        .padding(10)
        .overlay(RoundedRectangle(cornerRadius: 10).stroke(Theme.grey.opacity(0.25)))
    }
}
