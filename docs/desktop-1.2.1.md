# Tori 1.2.1 desktop verification

The 1.2.0 desktop audit used a disposable profile at 125% Windows scaling and a 1092 × 615 logical-pixel client area. Course, library, and settings content scrolled the root document. A one-line RTL passage had four pixels of overflow and showed its own scrollbar alongside the document scrollbar.

At desktop widths, navigation and the main content now have independent overflow. Courses, the library, settings, and progress share the main content scroller. At compact widths, navigation and content share a single vertical scroller. Practice allows a separate scrollbar for a genuinely long passage. Dialogs and wide tables maintain their own overflow. A stable gutter protects the main layout and RTL passage text, and forced-colors mode uses the system scrollbar.

The Windows title strip uses Electron’s title-bar overlay. The drag area is bounded by the overlay’s reported geometry, which leaves the operating system controls at their native physical edge. On the installed build, Windows hit testing returned the expected caption, minimize, maximize, and close results in light, dark, and RTL. The title double-click maximized and restored the window. The restored window moved by dragging, snapped with Win+Left, and kept its placement when the interface switched to Dari. The scrollbar thumb moved the course list. Minimizing preserved the typed session, and the native close command closed an active exercise normally.

- [Pashto practice and Windows caption buttons](release-evidence/1.2.1/pashto-typing.png)
- [Light settings and caption buttons](release-evidence/1.2.1/windows-light.png)
- [Dari settings and caption buttons](release-evidence/1.2.1/windows-rtl.png)
- [Installed native control results](release-evidence/1.2.1/native-controls.json)

Physical touchpad gestures, the Windows Snap Layouts hover panel, screen-reader operation, and Windows 10 remain outside the verified results. The unsigned Windows x64 build was tested on Windows 11.
