export interface ClockOptions {
    /** Seconds a whole day lasts. Default 240. */
    readonly dayLength?: number;
    /** The day number to start on. Default 1. */
    readonly day?: number;
    /** The hour to start at, from 0 up to but not including 24. Default 6. */
    readonly hour?: number;
}

export interface Clock {
    /** The day number, counting from the one it started on. */
    readonly day: number;
    /** The hour of the day as a number from 0 up to but not including 24, with a fraction for the minutes. */
    readonly hour: number;
    /** How far through the day it is, from 0 up to but not including 1. */
    readonly progress: number;
    /** Moves time on by `dt` seconds and returns how many days ended, which is 0 on most frames. Do daily work when it is not 0. */
    update(dt: number): number;
    /** True when the hour is from `from` up to but not including `to`. A range that crosses midnight, such as 22 to 5, works. */
    between(from: number, to: number): boolean;
    /** Ends the day now and starts the next one at `hour` (default: where the clock started). Use it for sleeping. */
    nextDay(hour?: number): void;
    /** Sets the day and hour, for loading a saved game. */
    set(day: number, hour: number): void;
}

const HOURS = 24;

/** A day clock: a day number and an hour that advance with the game's time. It has no timer and no calendar of its own. */
export function createClock({ dayLength = 240, day = 1, hour = 6 }: ClockOptions = {}): Clock {
    if (!(dayLength > 0) || !Number.isFinite(dayLength)) throw new Error("dayLength must be a positive number of seconds");
    if (!Number.isInteger(day) || day < 1) throw new Error("day must be a whole number from 1");
    if (!(hour >= 0 && hour < HOURS)) throw new Error("hour must be from 0 up to but not including 24");
    const home = hour;
    let today = day;
    let time = hour / HOURS;
    return {
        get day() {
            return today;
        },
        get hour() {
            return time * HOURS;
        },
        get progress() {
            return time;
        },
        update(dt) {
            time += Math.max(0, dt) / dayLength;
            const ended = Math.floor(time);
            time -= ended;
            today += ended;
            return ended;
        },
        between(from, to) {
            const now = time * HOURS;
            return from <= to ? now >= from && now < to : now >= from || now < to;
        },
        nextDay(at = home) {
            if (!(at >= 0 && at < HOURS)) throw new Error("hour must be from 0 up to but not including 24");
            today += 1;
            time = at / HOURS;
        },
        set(d, h) {
            if (!Number.isInteger(d) || d < 1) throw new Error("day must be a whole number from 1");
            if (!(h >= 0 && h < HOURS)) throw new Error("hour must be from 0 up to but not including 24");
            today = d;
            time = h / HOURS;
        }
    };
}
