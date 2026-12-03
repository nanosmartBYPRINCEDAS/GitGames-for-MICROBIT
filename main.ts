// ==========================================
// ELECROW ALL-IN-ONE MICRO:BIT KIT SUITE
// (PRESS BUTTON A TO START & SWITCH MODES)
// ==========================================

// --- Hardware Pin Configuration ---
let PIN_SLIDER = AnalogPin.P0     // Linear Potentiometer (Game & Meter Control)
let PIN_LED = DigitalPin.P16      // Onboard Red LED Module
let PIN_PIR = DigitalPin.P1       // PIR Motion Sensor
let PIN_VIBRO = DigitalPin.P2     // Vibration Motor

// --- Global State Variables ---
let started = false               // Stays false until Button A is pressed
let currentMode = 0               // 0: Menu, 1: Slider Catch Game, 2: Smart Patrol, 3: Sensor Meter
let gameActive = false
let playerY = 2
let obstacleX = 4
let obstacleY = 2
let score = 0
let alertCount = 0

// --- Custom Functional Modules ---

function showMenuIcon() {
    basic.showLeds(`
        . # . # .
        # . # . #
        . # . # .
        # . # . #
        . # . # .
    `)
}

// Mode 1: Catch Game controlled by the Linear Potentiometer (Slider)
function runSliderGame() {
    if (!gameActive) {
        gameActive = true
        score = 0
        obstacleX = 4
        obstacleY = Math.randomRange(0, 4)
        pins.digitalWritePin(PIN_LED, 0)
    }

    // Read slider (0-1023) and map to LED row (0-4)
    led.unplot(0, playerY)
    let sliderVal = pins.analogReadPin(PIN_SLIDER)
    playerY = Math.min(4, Math.floor(sliderVal / 205))

    // Move obstacle left
    led.unplot(obstacleX, obstacleY)
    obstacleX -= 1

    if (obstacleX < 0) {
        if (obstacleY == playerY) {
            // Caught! Flash external LED and play chime
            score += 1
            pins.digitalWritePin(PIN_LED, 1)
            music.playTone(Note.C5, music.beat(BeatFraction.Sixteenth))
            pins.digitalWritePin(PIN_LED, 0)
        } else {
            // Game Over: Buzz vibration motor & show score
            gameActive = false
            currentMode = 0
            pins.digitalWritePin(PIN_VIBRO, 1)
            music.playMelody("C5 B A G F E D C ", 180)
            pins.digitalWritePin(PIN_VIBRO, 0)
            basic.showString("SCORE:" + score)
            showMenuIcon()
            return
        }
        obstacleX = 4
        obstacleY = Math.randomRange(0, 4)
    }

    led.plot(0, playerY)
    led.plot(obstacleX, obstacleY)
}

// Mode 2: Smart Intruder & Dark Patrol (PIR Motion + Light + LED + Vibration)
function runSmartPatrol() {
    let motionDetected = pins.digitalReadPin(PIN_PIR)
    let ambientLight = input.lightLevel()

    // Trigger alarm if movement is detected OR room gets dark
    if (motionDetected == 1 || ambientLight < 40) {
        alertCount += 1
        pins.digitalWritePin(PIN_LED, 1)
        pins.digitalWritePin(PIN_VIBRO, 1)
        basic.showIcon(IconNames.Angry)
        music.playTone(Note.A5, music.beat(BeatFraction.Eighth))
        pins.digitalWritePin(PIN_VIBRO, 0)
    } else {
        pins.digitalWritePin(PIN_LED, 0)
        basic.showIcon(IconNames.Asleep)
    }
}

// Mode 3: Interactive Sensor Bar Graph (Potentiometer + LED)
function runSensorMeter() {
    let sliderVal = pins.analogReadPin(PIN_SLIDER)
    led.plotBarGraph(sliderVal, 1023)

    // Turn on external LED when slider passes 75%
    if (sliderVal > 750) {
        pins.digitalWritePin(PIN_LED, 1)
    } else {
        pins.digitalWritePin(PIN_LED, 0)
    }
}

// --- Initialization (Wait Screen) ---
basic.showArrow(ArrowNames.West) // Points to Button A

// --- Button A: Start & Mode Switcher ---
input.onButtonPressed(Button.A, function () {
    if (!started) {
        // First press wakes up and starts the system
        started = true
        currentMode = 1 // Jumps straight into Mode 1 (Game)
        music.playMelody("C5 E5 G5 ", 200)
        basic.clearScreen()
        return
    }

    // Subsequent presses cycle through the modes
    gameActive = false
    pins.digitalWritePin(PIN_LED, 0)
    pins.digitalWritePin(PIN_VIBRO, 0)
    basic.clearScreen()

    currentMode = (currentMode + 1) % 4
    music.playTone(Note.E5, music.beat(BeatFraction.Eighth))

    if (currentMode == 0) {
        basic.showString("ALERTS:" + alertCount)
        showMenuIcon()
    }
})

// --- Main Execution Loop ---
basic.forever(function () {
    if (!started) {
        // Keep pointing at Button A until pressed
        basic.showArrow(ArrowNames.West)
        basic.pause(300)
        return
    }

    if (currentMode == 1) {
        runSliderGame()
        basic.pause(300)
    } else if (currentMode == 2) {
        runSmartPatrol()
        basic.pause(250)
    } else if (currentMode == 3) {
        runSensorMeter()
        basic.pause(100)
    } else {
        // Mode 0: Idle Menu
        basic.pause(200)
    }
})
