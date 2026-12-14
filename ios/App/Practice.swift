import SwiftUI
import AVFoundation

struct Practice: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @State private var recorder: AVAudioRecorder?
    @State private var player: AVAudioPlayer?
    @State private var waiting = false
    @State private var message = ""
    @State private var ready = false
    @State private var active = true
    @State private var file = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".m4a")
    @State private var topic = 0
    private let prompts = [
        ("Numbers", "Try saying a phone number", "Meine Telefonnummer ist …", "null · eins · sieben · eins · drei · drei", "Pause briefly between digits. Use a made-up number."),
        ("Deutsch", "Introduce yourself", "Hallo, ich heiße Lukas.", "Ich wohne in Accra und lerne Deutsch.", "Try replacing the name and city with your own."),
        ("Kiswahili", "Greet a friend", "Habari yako?", "Nzuri, asante. Na wewe?", "How are you? Fine, thank you. And you?")
    ]
    private let session = AVAudioSession.sharedInstance()
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 22) {
                    Image(systemName: "waveform.circle.fill").font(.system(size: 70)).foregroundColor(.blue)
                    Picker("Practice topic", selection: $topic) {
                        ForEach(prompts.indices, id: \.self) { index in
                            Text(prompts[index].0).tag(index)
                        }
                    }.pickerStyle(.segmented).disabled(waiting || recorder != nil)
                    .onChange(of: topic) { _ in
                        player?.stop()
                        player = nil
                        if ready { try? session.setActive(false, options: .notifyOthersOnDeactivation) }
                        try? FileManager.default.removeItem(at: file)
                        ready = false
                        message = ""
                    }
                    Text(prompts[topic].1).font(.title2.bold())
                    Text(prompts[topic].2).font(.headline)
                    Text(prompts[topic].3)
                    Text(prompts[topic].4 + " This recording stays on your phone and is deleted when you switch topics or close this screen.")
                    Button(recorder == nil ? (ready ? "Record again" : "Record") : "Stop") {
                        if recorder != nil { stop() } else { request() }
                    }.buttonStyle(.borderedProminent).disabled(waiting)
                    if ready {
                        Button("Play recording") {
                            do {
                                player = try AVAudioPlayer(contentsOf: file)
                                if player?.play() != true { message = "Please record again." }
                            } catch { message = "Couldn’t play the recording." }
                        }
                    }
                    Text(message)
                }.multilineTextAlignment(.center).padding()
            }
            .navigationTitle("Mic check")
            .toolbar { Button("Done") { dismiss() } }
        }
        .onChange(of: phase) { value in if value == .background { dismiss() } }
        .onDisappear {
            active = false
            player?.stop()
            recorder?.stop()
            try? FileManager.default.removeItem(at: file)
            if recorder != nil || ready { try? session.setActive(false, options: .notifyOthersOnDeactivation) }
        }
    }
    private func request() {
        waiting = true
        session.requestRecordPermission { allowed in
            DispatchQueue.main.async {
                waiting = false
                guard active else { return }
                guard allowed else { message = "Allow microphone access in Settings to practise."; return }
                player?.stop()
                ready = false
                do {
                    try session.setCategory(.playAndRecord, options: [.defaultToSpeaker])
                    try session.setActive(true)
                    let mic = try AVAudioRecorder(url: file, settings: [
                        AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1
                    ])
                    guard mic.record(forDuration: 30) else { throw CocoaError(.fileWriteUnknown) }
                    recorder = mic
                    message = "Recording up to 30 seconds"
                    DispatchQueue.main.asyncAfter(deadline: .now() + 30) {
                        if active && recorder === mic { stop() }
                    }
                } catch {
                    try? session.setActive(false)
                    message = "Couldn’t start the microphone. Please try again."
                }
            }
        }
    }
    private func stop() {
        recorder?.stop()
        recorder = nil
        ready = true
        message = "Listen back before you start your assignment."
    }
}
