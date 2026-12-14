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
    private let session = AVAudioSession.sharedInstance()
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 22) {
                    Image(systemName: "waveform.circle.fill").font(.system(size: 70)).foregroundColor(.blue)
                    Text("Try saying a phone number").font(.title2.bold())
                    Text("Meine Telefonnummer ist …").font(.headline)
                    Text("null · eins · sieben · eins · drei · drei")
                    Text("Pause briefly between digits. Use a made-up number. This recording stays on your phone and is deleted when you close this screen.")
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
