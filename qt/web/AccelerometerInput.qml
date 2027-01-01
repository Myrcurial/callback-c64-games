import QtQuick

// Same interface as the Sailfish sensor reader; samples come from the browser.
Item {
    id: root
    enabled: false
    signal sample(real x, real y)

    Connections {
        target: host
        function onMotion(x, y) { if (root.enabled) root.sample(x, y) }
    }
}
