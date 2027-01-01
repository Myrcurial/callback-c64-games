import QtQuick

// Stands in for the Sailfish page: storage, sound and scaling around GameScreen.
Rectangle {
    id: root
    color: screen.item ? screen.item.color : "black"

    Loader {
        id: screen
        anchors.centerIn: parent
        scale: item ? Math.min(root.width / item.width, root.height / item.height) : 1
        source: "games/" + host.game + "/GameScreen.qml"
        onLoaded: {
            var saved = host.load("state")
            item.restore(saved)
            item.restoreScores(host.load("highscores") || "[]")
            // A browser may have no motion sensor, so Breakout starts on the keypad.
            if (!saved && host.game === "breakout") {
                item.tiltMode = false
                item.state.tiltMode = false
            }
            if (host.testing) item.arcadeMode = "playing"
            item.forceActiveFocus()
            host.ready()
        }
    }

    Connections {
        target: screen.item
        ignoreUnknownSignals: true
        function onSave(json) { host.store("state", json) }
        function onScoresSave(json) { host.store("highscores", json) }
        function onSound(name) { host.play(name) }
    }
}
