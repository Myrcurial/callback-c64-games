cmake_minimum_required(VERSION 3.21)
project(c64games LANGUAGES CXX)
find_package(Qt6 REQUIRED COMPONENTS Core Gui Qml Quick)
qt_standard_project_setup()
qt_add_executable(c64games main.cpp)

# Game sources are the pinned upstream files, embedded unchanged...
file(GLOB_RECURSE GAME_FILES RELATIVE ${CMAKE_CURRENT_SOURCE_DIR} games/*)
# ...except the sensor reader, which is replaced by one fed from the browser.
list(REMOVE_ITEM GAME_FILES games/breakout/AccelerometerInput.qml)
set_source_files_properties(web/AccelerometerInput.qml
    PROPERTIES QT_RESOURCE_ALIAS games/breakout/AccelerometerInput.qml)
qt_add_resources(c64games app PREFIX "/" FILES Main.qml web/AccelerometerInput.qml ${GAME_FILES})

target_link_libraries(c64games PRIVATE Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick)
target_link_options(c64games PRIVATE -lembind)
