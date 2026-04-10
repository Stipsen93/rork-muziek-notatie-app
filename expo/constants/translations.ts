export type Language = 'en' | 'nl';

export interface Translations {
  // Tabs
  tabLibrary: string;
  tabExplore: string;
  tabProfile: string;

  // Songs screen
  songs: string;
  bubblemap: string;
  searchSongs: string;
  noSongsYet: string;
  addFirstSong: string;
  addSong: string;
  addFolder: string;
  song: string;
  songPlural: string;

  // Explore screen
  topPopularSongs: string;
  noSongsAvailable: string;
  searchByUsername: string;
  searchResults: string;
  musicians: string;
  accounts: string;
  by: string;

  // Profile screen
  settings: string;
  defaultInstrument: string;
  language: string;
  logout: string;
  loggingOut: string;
  logoutConfirmTitle: string;
  logoutConfirmMessage: string;
  cancel: string;
  version: string;
  folders: string;
  folderPlural: string;

  // Language page
  selectLanguage: string;
  dutch: string;
  english: string;

  // Song viewer
  viewingAs: string;
  transposedFrom: string;
  to: string;
  delete: string;
  edit: string;
  songNotFound: string;
  goBack: string;
  noContent: string;
  deleteSongTitle: string;
  deleteSongMessage: string;
  viewAsInstrument: string;
  original: string;

  // Folder
  folderNotFound: string;
  noSongsInFolder: string;
  deleteFolder: string;
  deleteFolderMessage: string;

  // Add song
  newSong: string;
  editSong: string;
  save: string;
  update: string;
  visibility: string;
  visibleToEveryone: string;
  onlyForYou: string;
  songTitle: string;
  enterSongName: string;
  folder: string;
  noFolder: string;
  noFolderOptional: string;
  instrument: string;
  selectInstrument: string;
  key: string;
  tapToSelect: string;
  lyrics: string;
  withLyrics: string;
  withoutLyrics: string;
  typeLineAndEnter: string;
  nextLine: string;
  typeLineHint: string;
  addBar: string;
  addBarHint: string;
  selectChord: string;
  scaleOf: string;
  selectKeyHint: string;
  selectFolder: string;
  scanSheetMusic: string;
  scanDescription: string;
  takePhoto: string;
  chooseFromGallery: string;
  scan: string;
  scanFailed: string;
  scanFailedMessage: string;
  permissionNeeded: string;
  cameraPermissionRequired: string;

  // Create folder
  newFolder: string;
  editFolder: string;
  folderName: string;
  enterFolderName: string;
  selectSongs: string;
  noSongsAvailableYet: string;

  // Explore user
  user: string;
  looseSongs: string;
  onlyPublicVisible: string;
  noPublicSongs: string;
  tapFolderHint: string;
  chords: string;
  selected: string;
  import_: string;
  importSelection: string;
  importItems: string;

  // Recommended songs
  recommendedSongs: string;
  recommendedSongsSubtitle: string;

  // Import dialogs
  songAlreadyImported: string;
  songAlreadyImportedMessage: string;
  importAndRemoveOld: string;
  importAndKeepOld: string;
  importSong: string;
  importSongMessage: string;
  success: string;
  oldRemovedReimported: string;
  addedToLibrary: string;
  folderAlreadyImported: string;
  folderAlreadyImportedMessage: string;
  importFolder: string;
  importFolderMessage: string;
  oldFolderRemovedReimported: string;
  folderImported: string;

  // Auth
  welcomeBack: string;
  createAccount: string;
  login: string;
  register: string;
  username: string;
  usernamePlaceholder: string;
  firstName: string;
  firstNamePlaceholder: string;
  lastName: string;
  lastNamePlaceholder: string;
  email: string;
  emailPlaceholder: string;
  password: string;
  confirmPassword: string;
  loginButton: string;
  createAccountButton: string;
  noAccountYet: string;
  alreadyHaveAccount: string;
  registerHere: string;
  loginHere: string;
  error: string;
  somethingWentWrong: string;

  // Validation
  usernameRequired: string;
  usernameMinLength: string;
  firstNameRequired: string;
  lastNameRequired: string;
  confirmPasswordRequired: string;
  passwordsDontMatch: string;
  emailRequired: string;
  invalidEmail: string;
  passwordRequired: string;
  passwordMinLength: string;

  // SongCard
  lines: string;

  // Account details
  accountDetails: string;
  userDetails: string;
  editProfile: string;
  deleteAccount: string;
  deleteConfirm1Title: string;
  deleteConfirm1Message: string;
  deleteConfirm2Title: string;
  deleteConfirm2Message: string;
  deleteConfirm3Title: string;
  deleteConfirm3Message: string;
  keepSongsInDatabase: string;
  deleteSongsToo: string;
  deleteConfirm4Title: string;
  deleteConfirm4Message: string;
  confirmDelete: string;
  accountDeleted: string;
  accountDeletedMessage: string;
  profileUpdated: string;
  profileUpdatedMessage: string;
  usernameAlreadyTaken: string;
  savingProfile: string;
  deletingAccount: string;
  saveChanges: string;
  cancelEdit: string;

  // Preview
  preview: string;
  editBack: string;

  // Editor extras
  addBlankLine: string;
  insertLine: string;
  octaveUp: string;
  octaveDown: string;
  octaveNormal: string;

  // Tuner & Metronome
  tuner: string;
  metronome: string;
  inTune: string;
  noSignalDetected: string;
  tunerWebOnly: string;

  // Bulk visibility
  showAll: string;
  hideAll: string;

  // Measure grouping
  addLineInMeasure: string;
  measure: string;
  moveMeasureUp: string;
  moveMeasureDown: string;
}

const nl: Translations = {
  tabLibrary: 'Bibliotheek',
  tabExplore: 'Ontdekken',
  tabProfile: 'Profiel',

  songs: 'Nummers',
  bubblemap: 'Bubblemap',
  searchSongs: 'Zoek nummers...',
  noSongsYet: 'Nog geen nummers',
  addFirstSong: 'Voeg je eerste nummer toe en begin met het plaatsen van akkoorden boven de tekst',
  addSong: 'Nummer toevoegen',
  addFolder: 'Map toevoegen',
  song: 'nummer',
  songPlural: 'nummers',

  topPopularSongs: 'Top 10 populairste nummers',
  noSongsAvailable: 'Nog geen nummers beschikbaar',
  searchByUsername: 'Zoek op gebruikersnaam...',
  searchResults: 'Zoekresultaten',
  musicians: 'Muzikanten',
  accounts: 'Accounts',
  by: 'door',

  settings: 'Instellingen',
  defaultInstrument: 'Standaard instrument',
  language: 'Taal',
  logout: 'Uitloggen',
  loggingOut: 'Uitloggen...',
  logoutConfirmTitle: 'Uitloggen',
  logoutConfirmMessage: 'Weet je zeker dat je wilt uitloggen?',
  cancel: 'Annuleren',
  version: 'Versie',
  folders: 'mappen',
  folderPlural: 'mappen',

  selectLanguage: 'Kies je taal',
  dutch: 'Nederlands',
  english: 'Engels',

  viewingAs: 'Weergave als',
  transposedFrom: 'Getransponeerd van',
  to: 'naar',
  delete: 'Verwijderen',
  edit: 'Bewerken',
  songNotFound: 'Nummer niet gevonden',
  goBack: 'Terug',
  noContent: 'Nog geen inhoud',
  deleteSongTitle: 'Nummer verwijderen',
  deleteSongMessage: 'Weet je zeker dat je "{title}" wilt verwijderen?',
  viewAsInstrument: 'Weergave als instrument',
  original: 'Origineel',

  folderNotFound: 'Map niet gevonden',
  noSongsInFolder: 'Geen nummers in deze map',
  deleteFolder: 'Map verwijderen',
  deleteFolderMessage: 'Map "{name}" verwijderen? Nummers worden niet verwijderd.',

  newSong: 'Nieuw nummer',
  editSong: 'Nummer bewerken',
  save: 'Opslaan',
  update: 'Bijwerken',
  visibility: 'Zichtbaarheid',
  visibleToEveryone: 'Zichtbaar voor iedereen',
  onlyForYou: 'Alleen voor jou',
  songTitle: 'Titel nummer',
  enterSongName: 'Voer nummer naam in...',
  folder: 'Map',
  noFolder: 'Geen map',
  noFolderOptional: 'Geen map (optioneel)',
  instrument: 'Instrument',
  selectInstrument: 'Selecteer instrument...',
  key: 'Toonsoort',
  tapToSelect: 'Tik om te selecteren · Lang indrukken voor #, b en m',
  lyrics: 'Teksten',
  withLyrics: 'Met tekst',
  withoutLyrics: 'Zonder tekst',
  typeLineAndEnter: 'Typ een regel en druk op Enter...',
  nextLine: 'Volgende regel...',
  typeLineHint: 'Typ een tekstregel en druk op Enter.\nTik dan op + om een akkoord toe te voegen.',
  addBar: 'Maat toevoegen',
  addBarHint: 'Tik op "Maat toevoegen" om een maat te maken.\nTik dan op + om akkoorden toe te voegen en sleep om ze te positioneren.',
  selectChord: 'Selecteer akkoord',
  scaleOf: 'Toonladder van',
  selectKeyHint: 'Selecteer hierboven een toonsoort voor akkoorden op basis van de toonladder',
  selectFolder: 'Selecteer map',
  scanSheetMusic: 'Bladmuziek scannen',
  scanDescription: 'Maak een foto of upload een afbeelding van bladmuziek. AI haalt de noten en tekst eruit.',
  takePhoto: 'Foto maken',
  chooseFromGallery: 'Kies uit galerij',
  scan: 'Scan',
  scanFailed: 'Scan mislukt',
  scanFailedMessage: 'Kon de afbeelding niet analyseren. Probeer het opnieuw met een duidelijkere foto.',
  permissionNeeded: 'Toestemming nodig',
  cameraPermissionRequired: 'Camera-toestemming is vereist om bladmuziek te scannen.',

  newFolder: 'Nieuwe map',
  editFolder: 'Map bewerken',
  folderName: 'Mapnaam',
  enterFolderName: 'Voer mapnaam in...',
  selectSongs: 'Selecteer nummers',
  noSongsAvailableYet: 'Nog geen nummers beschikbaar',

  user: 'Gebruiker',
  looseSongs: 'Losse nummers',
  onlyPublicVisible: 'Alleen publieke items zichtbaar',
  noPublicSongs: 'Deze gebruiker heeft nog geen publieke nummers',
  tapFolderHint: 'Tik op map om te openen · Lang indrukken voor meerdere selectie',
  chords: 'akkoorden',
  selected: 'geselecteerd',
  import_: 'Importeer',
  importSelection: 'Importeer selectie',
  importItems: 'item(s) importeren?',

  recommendedSongs: 'Aanbevolen nummers',
  recommendedSongsSubtitle: 'Populaire nummers voor blaasinstrumenten',

  songAlreadyImported: 'Nummer al geïmporteerd',
  songAlreadyImportedMessage: 'Je hebt "{title}" al in je bibliotheek. Wat wil je doen?',
  importAndRemoveOld: 'Importeer & verwijder oude',
  importAndKeepOld: 'Importeer & behoud oude',
  importSong: 'Importeer nummer',
  importSongMessage: '"{title}" toevoegen aan je bibliotheek?',
  success: 'Gelukt',
  oldRemovedReimported: 'Oud nummer verwijderd en opnieuw geïmporteerd!',
  addedToLibrary: 'Nummer toegevoegd aan je bibliotheek!',
  folderAlreadyImported: 'Map al geïmporteerd',
  folderAlreadyImportedMessage: 'Je hebt de map "{name}" al in je bibliotheek. Wat wil je doen?',
  importFolder: 'Importeer map',
  importFolderMessage: 'Map "{name}" met {count} nummers toevoegen?',
  oldFolderRemovedReimported: 'Oude map verwijderd en "{name}" opnieuw geïmporteerd!',
  folderImported: 'Map "{name}" geïmporteerd!',

  welcomeBack: 'Welkom terug',
  createAccount: 'Maak een account',
  login: 'Inloggen',
  register: 'Registreren',
  username: 'Gebruikersnaam',
  usernamePlaceholder: 'bijv. muzikant123',
  firstName: 'Voornaam',
  firstNamePlaceholder: 'Je voornaam',
  lastName: 'Achternaam',
  lastNamePlaceholder: 'Je achternaam',
  email: 'E-mailadres',
  emailPlaceholder: 'je@email.com',
  password: 'Wachtwoord',
  confirmPassword: 'Wachtwoord herhalen',
  loginButton: 'Inloggen',
  createAccountButton: 'Account aanmaken',
  noAccountYet: 'Nog geen account?',
  alreadyHaveAccount: 'Heb je al een account?',
  registerHere: 'Registreer hier',
  loginHere: 'Log hier in',
  error: 'Fout',
  somethingWentWrong: 'Er is iets misgegaan',

  usernameRequired: 'Gebruikersnaam is verplicht',
  usernameMinLength: 'Minimaal 3 tekens',
  firstNameRequired: 'Voornaam is verplicht',
  lastNameRequired: 'Achternaam is verplicht',
  confirmPasswordRequired: 'Bevestig je wachtwoord',
  passwordsDontMatch: 'Wachtwoorden komen niet overeen',
  emailRequired: 'E-mailadres is verplicht',
  invalidEmail: 'Ongeldig e-mailadres',
  passwordRequired: 'Wachtwoord is verplicht',
  passwordMinLength: 'Minimaal 6 tekens',

  lines: 'regels',

  accountDetails: 'Account gegevens',
  userDetails: 'Gebruikersgegevens',
  editProfile: 'Bewerken',
  deleteAccount: 'Account verwijderen',
  deleteConfirm1Title: 'Account verwijderen',
  deleteConfirm1Message: 'Weet je zeker dat je je account wilt verwijderen?',
  deleteConfirm2Title: 'Let op!',
  deleteConfirm2Message: 'Deze actie is permanent en kan niet ongedaan worden gemaakt!',
  deleteConfirm3Title: 'Jouw nummers',
  deleteConfirm3Message: 'Wat moet er gebeuren met je nummers?',
  keepSongsInDatabase: 'Nummers bewaren in database',
  deleteSongsToo: 'Nummers ook verwijderen',
  deleteConfirm4Title: 'Laatste kans!',
  deleteConfirm4Message: 'Weet je echt zeker dat je je account wilt verwijderen? Dit kan niet ongedaan worden gemaakt.',
  confirmDelete: 'Ja, verwijder',
  accountDeleted: 'Account verwijderd',
  accountDeletedMessage: 'Je account is succesvol verwijderd.',
  profileUpdated: 'Profiel bijgewerkt',
  profileUpdatedMessage: 'Je gegevens zijn succesvol bijgewerkt.',
  usernameAlreadyTaken: 'Gebruikersnaam is al in gebruik',
  savingProfile: 'Opslaan...',
  deletingAccount: 'Verwijderen...',
  saveChanges: 'Opslaan',
  cancelEdit: 'Annuleren',

  preview: 'Preview',
  editBack: 'Bewerken',

  addBlankLine: 'Lege regel',
  insertLine: 'Regel invoegen',
  octaveUp: 'Octaaf omhoog',
  octaveDown: 'Octaaf omlaag',
  octaveNormal: 'Normaal',

  tuner: 'Stemmer',
  metronome: 'Metronoom',
  inTune: 'Zuiver',
  noSignalDetected: 'Wacht op signaal...',
  tunerWebOnly: 'Stemmer werkt via de browser preview',

  showAll: 'Alles zichtbaar',
  hideAll: 'Alles verbergen',

  addLineInMeasure: 'Regel toevoegen in maat',
  measure: 'Maat',
  moveMeasureUp: 'Omhoog',
  moveMeasureDown: 'Omlaag',
};

const en: Translations = {
  tabLibrary: 'Library',
  tabExplore: 'Explore',
  tabProfile: 'Profile',

  songs: 'Songs',
  bubblemap: 'Bubblemap',
  searchSongs: 'Search songs...',
  noSongsYet: 'No songs yet',
  addFirstSong: 'Add your first song and start placing chords above the lyrics',
  addSong: 'Add Song',
  addFolder: 'Add Folder',
  song: 'song',
  songPlural: 'songs',

  topPopularSongs: 'Top 10 most popular songs',
  noSongsAvailable: 'No songs available yet',
  searchByUsername: 'Search by username...',
  searchResults: 'Search results',
  musicians: 'Musicians',
  accounts: 'Accounts',
  by: 'by',

  settings: 'Settings',
  defaultInstrument: 'Default Instrument',
  language: 'Language',
  logout: 'Log out',
  loggingOut: 'Logging out...',
  logoutConfirmTitle: 'Log out',
  logoutConfirmMessage: 'Are you sure you want to log out?',
  cancel: 'Cancel',
  version: 'Version',
  folders: 'folders',
  folderPlural: 'folders',

  selectLanguage: 'Select your language',
  dutch: 'Dutch',
  english: 'English',

  viewingAs: 'Viewing as',
  transposedFrom: 'Transposed from',
  to: 'to',
  delete: 'Delete',
  edit: 'Edit',
  songNotFound: 'Song not found',
  goBack: 'Go Back',
  noContent: 'No content yet',
  deleteSongTitle: 'Delete Song',
  deleteSongMessage: 'Are you sure you want to delete "{title}"?',
  viewAsInstrument: 'View as Instrument',
  original: 'Original',

  folderNotFound: 'Folder not found',
  noSongsInFolder: 'No songs in this folder',
  deleteFolder: 'Delete Folder',
  deleteFolderMessage: 'Delete "{name}"? Songs will be unassigned but not deleted.',

  newSong: 'New Song',
  editSong: 'Edit Song',
  save: 'Save',
  update: 'Update',
  visibility: 'Visibility',
  visibleToEveryone: 'Visible to everyone',
  onlyForYou: 'Only for you',
  songTitle: 'Song Title',
  enterSongName: 'Enter song name...',
  folder: 'Folder',
  noFolder: 'No folder',
  noFolderOptional: 'No folder (optional)',
  instrument: 'Instrument',
  selectInstrument: 'Select instrument...',
  key: 'Key',
  tapToSelect: 'Tap to select · Long press for #, b and m',
  lyrics: 'Lyrics',
  withLyrics: 'With Lyrics',
  withoutLyrics: 'Without Lyrics',
  typeLineAndEnter: 'Type a line and press Enter...',
  nextLine: 'Next line...',
  typeLineHint: 'Type a lyric line and press Enter.\nThen tap + to add a chord.',
  addBar: 'Add Bar',
  addBarHint: 'Tap "Add Bar" to create a measure.\nThen tap + to add chords and drag to position them.',
  selectChord: 'Select chord',
  scaleOf: 'Scale of',
  selectKeyHint: 'Select a key above for scale-based chords',
  selectFolder: 'Select Folder',
  scanSheetMusic: 'Scan Sheet Music',
  scanDescription: 'Take a photo or upload an image of sheet music. AI will extract the notes and lyrics.',
  takePhoto: 'Take Photo',
  chooseFromGallery: 'Choose from Gallery',
  scan: 'Scan',
  scanFailed: 'Scan failed',
  scanFailedMessage: 'Could not analyze the image. Please try again with a clearer photo.',
  permissionNeeded: 'Permission needed',
  cameraPermissionRequired: 'Camera permission is required to scan sheet music.',

  newFolder: 'New Folder',
  editFolder: 'Edit Folder',
  folderName: 'Folder Name',
  enterFolderName: 'Enter folder name...',
  selectSongs: 'Select Songs',
  noSongsAvailableYet: 'No songs available yet',

  user: 'User',
  looseSongs: 'Loose songs',
  onlyPublicVisible: 'Only public items visible',
  noPublicSongs: 'This user has no public songs yet',
  tapFolderHint: 'Tap folder to open · Long press for multi-select',
  chords: 'chords',
  selected: 'selected',
  import_: 'Import',
  importSelection: 'Import selection',
  importItems: 'item(s) to import?',

  recommendedSongs: 'Recommended songs',
  recommendedSongsSubtitle: 'Popular songs for wind instruments',

  songAlreadyImported: 'Song already imported',
  songAlreadyImportedMessage: 'You already have "{title}" in your library. What do you want to do?',
  importAndRemoveOld: 'Import & remove old',
  importAndKeepOld: 'Import & keep old',
  importSong: 'Import song',
  importSongMessage: 'Add "{title}" to your library?',
  success: 'Success',
  oldRemovedReimported: 'Old song removed and reimported!',
  addedToLibrary: 'Song added to your library!',
  folderAlreadyImported: 'Folder already imported',
  folderAlreadyImportedMessage: 'You already have folder "{name}" in your library. What do you want to do?',
  importFolder: 'Import folder',
  importFolderMessage: 'Add folder "{name}" with {count} songs?',
  oldFolderRemovedReimported: 'Old folder removed and "{name}" reimported!',
  folderImported: 'Folder "{name}" imported!',

  welcomeBack: 'Welcome back',
  createAccount: 'Create an account',
  login: 'Login',
  register: 'Register',
  username: 'Username',
  usernamePlaceholder: 'e.g. musician123',
  firstName: 'First name',
  firstNamePlaceholder: 'Your first name',
  lastName: 'Last name',
  lastNamePlaceholder: 'Your last name',
  email: 'Email address',
  emailPlaceholder: 'you@email.com',
  password: 'Password',
  confirmPassword: 'Confirm password',
  loginButton: 'Login',
  createAccountButton: 'Create account',
  noAccountYet: 'No account yet?',
  alreadyHaveAccount: 'Already have an account?',
  registerHere: 'Register here',
  loginHere: 'Login here',
  error: 'Error',
  somethingWentWrong: 'Something went wrong',

  usernameRequired: 'Username is required',
  usernameMinLength: 'Minimum 3 characters',
  firstNameRequired: 'First name is required',
  lastNameRequired: 'Last name is required',
  confirmPasswordRequired: 'Confirm your password',
  passwordsDontMatch: 'Passwords do not match',
  emailRequired: 'Email is required',
  invalidEmail: 'Invalid email address',
  passwordRequired: 'Password is required',
  passwordMinLength: 'Minimum 6 characters',

  lines: 'lines',

  accountDetails: 'Account details',
  userDetails: 'User details',
  editProfile: 'Edit',
  deleteAccount: 'Delete account',
  deleteConfirm1Title: 'Delete account',
  deleteConfirm1Message: 'Are you sure you want to delete your account?',
  deleteConfirm2Title: 'Warning!',
  deleteConfirm2Message: 'This action is permanent and cannot be undone!',
  deleteConfirm3Title: 'Your songs',
  deleteConfirm3Message: 'What should happen with your songs?',
  keepSongsInDatabase: 'Keep songs in database',
  deleteSongsToo: 'Delete songs too',
  deleteConfirm4Title: 'Last chance!',
  deleteConfirm4Message: 'Are you really sure you want to delete your account? This cannot be undone.',
  confirmDelete: 'Yes, delete',
  accountDeleted: 'Account deleted',
  accountDeletedMessage: 'Your account has been successfully deleted.',
  profileUpdated: 'Profile updated',
  profileUpdatedMessage: 'Your details have been successfully updated.',
  usernameAlreadyTaken: 'Username is already taken',
  savingProfile: 'Saving...',
  deletingAccount: 'Deleting...',
  saveChanges: 'Save changes',
  cancelEdit: 'Cancel',

  preview: 'Preview',
  editBack: 'Edit',

  addBlankLine: 'Blank line',
  insertLine: 'Insert line',
  octaveUp: 'Octave up',
  octaveDown: 'Octave down',
  octaveNormal: 'Normal',

  tuner: 'Tuner',
  metronome: 'Metronome',
  inTune: 'In tune',
  noSignalDetected: 'Waiting for signal...',
  tunerWebOnly: 'Tuner works via browser preview',

  showAll: 'Show all',
  hideAll: 'Hide all',

  addLineInMeasure: 'Add line in measure',
  measure: 'Bar',
  moveMeasureUp: 'Move up',
  moveMeasureDown: 'Move down',
};

export const translations: Record<Language, Translations> = { en, nl };
