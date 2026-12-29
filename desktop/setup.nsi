; The Windows setup, compiled with makensis: no administrator needed, a shortcut on the desktop and one in the start menu, and a way to take it off again.
Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
Name "Return to Redline"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Return to Redline"
InstallDirRegKey HKCU "Software\Return to Redline" "Folder"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Return to Redline"
!define EXE "Return to Redline.exe"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Play Return to Redline"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "Return to Redline"
VIAddVersionKey "FileDescription" "Return to Redline setup"
VIAddVersionKey "FileVersion" "1.0.0"
VIAddVersionKey "LegalCopyright" ""
Section
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources\app"
!ifdef NSIS_WIN32_MAKENSIS
  File /r "${FROM}\*"
!else
  File /r "${FROM}/*"
!endif
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Return to Redline.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$SMPROGRAMS\Return to Redline.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "Software\Return to Redline" "Folder" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayName" "Return to Redline"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "1.0.0"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" "$0"
SectionEnd
; Only what the setup itself put there, by name. Saved games are kept elsewhere and stay.
Section "Uninstall"
  RMDir /r "$INSTDIR\resources\app"
  RMDir "$INSTDIR\resources"
  Delete "$INSTDIR\locales\en-US.pak"
  RMDir "$INSTDIR\locales"
  Delete "$INSTDIR\chrome_100_percent.pak"
  Delete "$INSTDIR\chrome_200_percent.pak"
  Delete "$INSTDIR\resources.pak"
  Delete "$INSTDIR\d3dcompiler_47.dll"
  Delete "$INSTDIR\dxcompiler.dll"
  Delete "$INSTDIR\electron_wer.dll"
  Delete "$INSTDIR\ffmpeg.dll"
  Delete "$INSTDIR\vk_swiftshader.dll"
  Delete "$INSTDIR\vulkan-1.dll"
  Delete "$INSTDIR\snapshot_blob.bin"
  Delete "$INSTDIR\v8_context_snapshot.bin"
  Delete "$INSTDIR\icudtl.dat"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\Return to Redline.lnk"
  Delete "$SMPROGRAMS\Return to Redline.lnk"
  DeleteRegKey HKCU "${KEY}"
  DeleteRegKey HKCU "Software\Return to Redline"
SectionEnd
