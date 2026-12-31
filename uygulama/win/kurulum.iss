; İşte Hesap — Windows kurulum betiği (Inno Setup 6)
#define Surum GetEnv("IH_SURUM")
#if Surum == ""
  #define Surum "1.0"
#endif

[Setup]
AppId={{7E1C9B52-3B6A-4C31-9C2E-1A7D5B0E4F11}
AppName=İşte Hesap
AppVersion={#Surum}
AppVerName=İşte Hesap {#Surum}
AppPublisher=Ladivu
DefaultDirName={localappdata}\Programs\Iste Hesap
DefaultGroupName=İşte Hesap
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=IsteHesap-Kurulum-{#Surum}
SetupIconFile=..\build\icon.ico
UninstallDisplayIcon={app}\Iste Hesap.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes

[Languages]
Name: "tr"; MessagesFile: "compiler:Languages\Turkish.isl"

[Tasks]
Name: "masaustu"; Description: "Masaüstüne kısayol oluştur"; GroupDescription: "Ek simgeler:"

[Files]
Source: "..\dist\Iste Hesap-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\İşte Hesap"; Filename: "{app}\Iste Hesap.exe"
Name: "{autodesktop}\İşte Hesap"; Filename: "{app}\Iste Hesap.exe"; Tasks: masaustu

[Run]
Filename: "{app}\Iste Hesap.exe"; Description: "İşte Hesap'ı şimdi aç"; Flags: nowait postinstall skipifsilent
