import { execFileSync } from "node:child_process";
import { existsSync, copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnv } from "vite";
const mode = process.argv[2];
const web = loadEnv("production", ".");
if (!web.VITE_GOOGLE_WEB_CLIENT_ID?.endsWith(".apps.googleusercontent.com"))
  throw Error("Configure VITE_GOOGLE_WEB_CLIENT_ID for Android login.");
const env = { ...process.env };
const local = resolve(".toolchain");
const windows = process.platform === "win32";
const run = (command, args, options = {}) =>
  execFileSync(command, args, {
    env,
    stdio: "inherit",
    shell: windows,
    ...options,
  });
if (existsSync(local + "/jdk/bin/java")) env.JAVA_HOME = local + "/jdk";
if (existsSync(local + "/sdk/platforms/android-36"))
  env.ANDROID_HOME = local + "/sdk";
let gradle = windows ? "gradlew.bat" : "./gradlew";
if (existsSync(local + "/gradle-8.14.3/bin/gradle")) {
  gradle = local + "/gradle-8.14.3/bin/gradle";
  env.GRADLE_USER_HOME = local + "/cache";
}
run("vite", ["build"]);
run("cap", ["sync", "android"]);
const builds = [];
if (mode !== "aab")
  builds.push([
    "assembleDebug",
    "apk/debug/app-debug.apk",
    "PrepSprint-debug.apk",
  ]);
if (mode !== "apk")
  builds.push([
    "bundleRelease",
    "bundle/release/app-release.aab",
    env.PREPSPRINT_KEYSTORE
      ? "PrepSprint-release.aab"
      : "PrepSprint-unsigned.aab",
  ]);
run(gradle, ["--max-workers=4", ...builds.map((x) => ":app:" + x[0])], {
  cwd: "android",
});
mkdirSync("artifacts", { recursive: true });
for (const [, src, name] of builds) {
  copyFileSync("android/app/build/outputs/" + src, "artifacts/" + name);
  console.log("Built artifacts/" + name);
}
