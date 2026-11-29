; Mica's Windows installer additions (electron-builder NSIS).

!macro customInit
  ; Mica 1.4 and older used a different engine and installer, in the same folder.
  ; (Recognized by its WebView2 files; the new uninstaller has the same name as the old one.)
  ; Remove that old program (never the user's data in %LOCALAPPDATA%\Mica) before installing.
  IfFileExists "$LOCALAPPDATA\Programs\Mica\Microsoft.Web.WebView2.Core.dll" 0 noOldMica
    nsExec::Exec 'taskkill /F /IM Mica.exe'
    Sleep 800
    RMDir /r "$LOCALAPPDATA\Programs\Mica"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Mica"
  noOldMica:
!macroend

!macro customInstall
  ; Let Mica be picked as the default browser in Windows Settings.
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica" "" "Mica"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\DefaultIcon" "" "$INSTDIR\Mica.exe,0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\shell\open\command" "" '"$INSTDIR\Mica.exe"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities" "ApplicationName" "Mica"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities" "ApplicationDescription" "A fast, light browser"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities" "ApplicationIcon" "$INSTDIR\Mica.exe,0"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\URLAssociations" "http" "MicaURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\URLAssociations" "https" "MicaURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\FileAssociations" ".htm" "MicaHTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\FileAssociations" ".html" "MicaHTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\FileAssociations" ".pdf" "MicaHTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\FileAssociations" ".svg" "MicaHTML"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\Mica\Capabilities\StartMenu" "StartMenuInternet" "Mica"
  WriteRegStr HKCU "Software\RegisteredApplications" "Mica" "Software\Clients\StartMenuInternet\Mica\Capabilities"
  WriteRegStr HKCU "Software\Classes\MicaURL" "" "Mica URL"
  WriteRegStr HKCU "Software\Classes\MicaURL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\MicaURL\DefaultIcon" "" "$INSTDIR\Mica.exe,0"
  WriteRegStr HKCU "Software\Classes\MicaURL\shell\open\command" "" '"$INSTDIR\Mica.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\MicaHTML" "" "Mica Document"
  WriteRegStr HKCU "Software\Classes\MicaHTML\DefaultIcon" "" "$INSTDIR\Mica.exe,0"
  WriteRegStr HKCU "Software\Classes\MicaHTML\shell\open\command" "" '"$INSTDIR\Mica.exe" "%1"'
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\Mica"
  DeleteRegValue HKCU "Software\RegisteredApplications" "Mica"
  DeleteRegKey HKCU "Software\Classes\MicaURL"
  DeleteRegKey HKCU "Software\Classes\MicaHTML"
!macroend
