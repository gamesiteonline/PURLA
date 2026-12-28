<p align="center">
  <img src="docs/assets/purla.svg" width="100%" alt="PURLA — Connection, with a softer touch. Two stitched chat bubbles, one with a cream heart." />
</p>

<p align="center">
  <strong>PURLA for Android · v1.4.2 early access</strong><br />
  December 27, 2026 · Android 7.0+ · ARM64 · 81.3 MB
</p>

<p align="center">
  <a href="https://github.com/gamesiteonline/PURLA/releases/download/v1.4.2/PURLA-1.4.2.apk"><img src="docs/assets/download.svg" width="226" alt="Download the signed v1.4.2 APK" /></a>
  <a href="https://github.com/gamesiteonline/PURLA/releases/tag/v1.4.2"><img src="docs/assets/release.svg" width="188" alt="Read the v1.4.2 release notes on GitHub" /></a>
</p>

<p align="center">
  <a href="#install-or-update">Install or update</a> · <a href="#verify-the-apk">Verify the APK</a> · <a href="#testing-status">Testing status</a>
</p>

PURLA brings chats, voice notes and calls together in a raspberry-and-cream design. With v1.4.2, you can read saved conversations while PURLA retries messages waiting to send.

> **Early access** · Installation on a physical phone, real calls and production features still need testing. If you rely on PURLA every day, wait for those checks before switching.

## What’s new in v1.4.2

- **Open chats sooner.** PURLA starts faster using an encrypted cache tied to your sign-in. Cached history stays read-only while queued messages replay.
- **Check for calls right away.** PURLA can check for incoming calls while the inbox is still loading.
- **Less background activity.** The app makes fewer duplicate inbox requests, writes to the cache less often and cuts down on idle recorder checks and unnecessary screen refreshes.
- **Keep drafts consistent.** This release improves how PURLA saves encrypted drafts and clears expired sessions.
- **Find stable updates in Settings.** When PURLA detects an official stable release, Settings offers a download button. Use the APK above for this early-access build.

## Install or update

Before changing an existing installation, save important local messages, drafts and media somewhere you control. Confirm you can sign in again. Uninstalling can erase local data.

| Your current version | What to do |
| --- | --- |
| First install | Confirm your phone runs Android 7.0 or newer and supports 64-bit ARM apps. Open the verified APK and choose **Install**. |
| [v1.4.1](https://github.com/gamesiteonline/PURLA/releases/tag/v1.4.1) | Both builds use the same package and signing certificate. Android can accept v1.4.2 as an in-place update. Keep v1.4.1 installed, open the verified APK and choose **Update**. |
| v1.2.0 or v1.3 test | These builds use a different signing certificate. A direct update is blocked. Only consider a fresh install after safeguarding your data. If you cannot save it, keep your current installation. |
| Unknown version or unexpected prompt | Cancel and check your installed version. Do not uninstall to clear a warning or bypass a signature mismatch. |

If Android asks for permission to install from this source, grant it only for this installation and turn it off afterward. Keep Play Protect enabled. Stop if Android flags the file.

## Verify the APK

Download [PURLA-1.4.2.apk](https://github.com/gamesiteonline/PURLA/releases/download/v1.4.2/PURLA-1.4.2.apk) from the [official release](https://github.com/gamesiteonline/PURLA/releases/tag/v1.4.2). The package is `app.purla.mobile.plush`, version code **7**. Use a SHA-256 tool to compare the file with the full digest below before opening it. If it differs, discard the file.

```text
4c5fbedadba36434c4fc17be3276295c035da5392778aecf0a8ba44f0755c6bb
```

## Testing status

**Passed according to the release notes** · Eight Android regression scripts, Android and root type checks, and ten root tests passed. The release checks also covered the minified Hermes bundle, APK alignment, package, version and signing certificate.

**Still pending** · Installation and upgrade on physical phones, real calls and production feature checks. Dependency access blocked a clean Gradle build, so this candidate reuses the unchanged v1.4.1 native shell. Backend data and migrations remain unchanged.

For the exact candidate source, use the [attached Android source ZIP](https://github.com/gamesiteonline/PURLA/releases/download/v1.4.2/PURLA-Android-Source-1.4.2-Candidate.zip). GitHub’s automatic source archives follow the tag and may differ from the APK build workspace.

---

<p align="center">Developed by <strong>Fahad Mohammed</strong> · <a href="https://github.com/gamesiteonline">GameSite Online</a></p>
