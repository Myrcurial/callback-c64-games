// Browser host for the games' unchanged QML screens. One game per page load:
// the cabinet removes the iframe to power cycle.
#include <QGuiApplication>
#include <QKeyEvent>
#include <QQmlContext>
#include <QQuickView>
#include <emscripten/bind.h>
#include <emscripten/val.h>
#include <string>

class Host : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString game READ game CONSTANT)
    Q_PROPERTY(bool testing READ testing CONSTANT)
public:
    QString game() const { return param("game"); }
    bool testing() const { return param("test") == "1"; }

    Q_INVOKABLE QString load(const QString &name) const {
        auto value = storage().call<emscripten::val>("getItem", key(name));
        return value.isNull() ? QString() : QString::fromStdString(value.as<std::string>());
    }
    Q_INVOKABLE void store(const QString &name, const QString &value) const {
        storage().call<void>("setItem", key(name), value.toStdString());
    }
    Q_INVOKABLE void play(const QString &name) const {
        emscripten::val::global("c64Sound")(game().toStdString(), name.toStdString());
    }
    Q_INVOKABLE void ready() const { emscripten::val::global("c64Ready")(); }

signals:
    void motion(double x, double y);

private:
    static emscripten::val storage() { return emscripten::val::global("localStorage"); }
    std::string key(const QString &name) const {
        return ("callback-c64-games:qt:" + game() + ":" + name).toStdString();
    }
    static QString param(const char *name) {
        auto search = emscripten::val::global("location")["search"];
        auto params = emscripten::val::global("URLSearchParams").new_(search);
        auto value = params.call<emscripten::val>("get", std::string(name));
        return value.isNull() ? QString() : QString::fromStdString(value.as<std::string>());
    }
};

static Host *host = nullptr;
static QQuickView *view = nullptr;

static void sendKey(int code, const std::string &text, bool down, bool repeat) {
    if (!view) return;
    QKeyEvent event(down ? QEvent::KeyPress : QEvent::KeyRelease, code, Qt::NoModifier,
                    QString::fromStdString(text), repeat);
    QCoreApplication::sendEvent(view, &event);
}
static void sendMotion(double x, double y) { if (host) emit host->motion(x, y); }

EMSCRIPTEN_BINDINGS(c64games) {
    emscripten::function("sendKey", &sendKey);
    emscripten::function("sendMotion", &sendMotion);
}

int main(int argc, char **argv) {
    // Same renderer as the native reference screenshots.
    QQuickWindow::setGraphicsApi(QSGRendererInterface::Software);
    auto *app = new QGuiApplication(argc, argv);
    host = new Host;
    view = new QQuickView;
    view->rootContext()->setContextProperty("host", host);
    view->setResizeMode(QQuickView::SizeRootObjectToView);
    view->setSource(QUrl("qrc:/Main.qml"));
    view->showFullScreen();
    view->requestActivate();
    return app->exec();
}

#include "main.moc"
