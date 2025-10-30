import { StyleSheet } from "react-native";

/**
 * Done with VSCode Extension: Tailwind Shades
 * Thanks to Omar Bourhaouta!
 */
const tailwindLikeColorPallette = {
  white: {
    100: "#ffffff",
    200: "#ffffff",
    300: "#ffffff",
    400: "#ffffff",
    500: "#ffffff",
    600: "#cccccc",
    700: "#999999",
    800: "#666666",
    900: "#333333",
  },
  gray: {
    100: "#e6e6e6",
    200: "#cccccc",
    300: "#b3b3b3",
    400: "#999999",
    500: "#808080",
    600: "#666666",
    700: "#4d4d4d",
    800: "#333333",
    900: "#1a1a1a",
  },
  blue: {
    100: "#ccccff",
    200: "#9999ff",
    300: "#6666ff",
    400: "#3333ff",
    500: "#0000ff",
    600: "#0000cc",
    700: "#000099",
    800: "#000066",
    900: "#000033",
  },
  red: {
    100: "#ffcccc",
    200: "#ff9999",
    300: "#ff6666",
    400: "#ff3333",
    500: "#ff0000",
    600: "#cc0000",
    700: "#990000",
    800: "#660000",
    900: "#330000",
  },
  yellow: {
    100: "#ffffcc",
    200: "#ffff99",
    300: "#ffff66",
    400: "#ffff33",
    500: "#ffff00",
    600: "#cccc00",
    700: "#999900",
    800: "#666600",
    900: "#333300",
  },
  green: {
    100: "#cce6cc",
    200: "#99cc99",
    300: "#66b366",
    400: "#339933",
    500: "#008000",
    600: "#006600",
    700: "#004d00",
    800: "#003300",
    900: "#001a00",
  },
  orange: {
    100: "#ffedcc",
    200: "#ffdb99",
    300: "#ffc966",
    400: "#ffb733",
    500: "#ffa500",
    600: "#cc8400",
    700: "#996300",
    800: "#664200",
    900: "#332100",
  },
  purple: {
    100: "#e6cce6",
    200: "#cc99cc",
    300: "#b366b3",
    400: "#993399",
    500: "#800080",
    600: "#660066",
    700: "#4d004d",
    800: "#330033",
    900: "#1a001a",
  },
  pink: {
    100: "#fff2f5",
    200: "#ffe6ea",
    300: "#ffd9e0",
    400: "#ffcdd5",
    500: "#ffc0cb",
    600: "#cc9aa2",
    700: "#99737a",
    800: "#664d51",
    900: "#332629",
  },
};

const appColorPallette = {
  mainColorPallete: {
    100: "#fefefe",
    200: "#fcfcfc",
    300: "#fbfbfb",
    400: "#f9f9f9",
    500: "#f8f8f8",
    600: "#c6c6c6",
    700: "#959595",
    800: "#636363",
    900: "#323232",
  },
  buttonMainPallete: {
    100: "#fffdf3",
    200: "#fefbe7",
    300: "#fef9db",
    400: "#fdf7cf",
    500: "#fdf5c3",
    600: "#cac49c",
    700: "#989375",
    800: "#65624e",
    900: "#333127",
  },
  buttonSecondaryPallete: {
    100: "#dbe5e5",
    200: "#b7cacb",
    300: "#93b0b0",
    400: "#6f9596",
    500: "#4b7b7c",
    600: "#3c6263",
    700: "#2d4a4a",
    800: "#1e3132",
    900: "#0f1919",
  },
};

const uiSizes = {
  iconTitle: 24,
  iconMeta: 16,
  btnMinHeight: 20,
  btnText: 15,
};

const styles = StyleSheet.create({
  topContainer: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 80,
  },
  container: {
    flex: 1,
    backgroundColor: appColorPallette.mainColorPallete[500],
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  bottomContainer: {
    backgroundColor: "transparent",
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 24,
    marginTop: 12,
    alignItems: "center",
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  greetingLeft: {
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },

  greetingText: {
    fontSize: 16,
    color: appColorPallette.mainColorPallete[700],
    fontWeight: "500",
  },

  headerText: {
    fontSize: 20,
    fontWeight: "700",
    color: appColorPallette.mainColorPallete[900],
  },
  userImage: {
    width: 65,
    height: 65,
    borderRadius: 30,
  },

  userImageFixed: {
    flexShrink: 0,
    marginLeft: 4,
  },
  card: {
    backgroundColor: appColorPallette.mainColorPallete[100],
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 12,
    elevation: 2,
  },
  cardHighlighted: {
    backgroundColor: tailwindLikeColorPallette.red[100],
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 12,
    elevation: 2,
  },
  sessionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  sessionTitleText: {
    fontSize: 18,
    fontWeight: "700",
    color: appColorPallette.mainColorPallete[900],
  },
  sessionDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  sessionDetailText: {
    fontSize: 14,
    color: appColorPallette.mainColorPallete[800],
    marginLeft: 8,
    flexShrink: 1,
    maxWidth: "95%",
    flexWrap: "wrap",
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: appColorPallette.mainColorPallete[600],
    marginVertical: 8,
  },
  coachNoteLabel: {
    fontWeight: "600",
    marginBottom: 4,
    color: appColorPallette.mainColorPallete[900],
    marginTop: 4,
  },
  coachNote: {
    fontSize: 14,
    color: appColorPallette.mainColorPallete[700],
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 4,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: appColorPallette.buttonSecondaryPallete[500],
    paddingVertical: 8,
    justifyContent: "center",
    borderRadius: 8,
    alignItems: "center",
  },
  primaryButtonActive: {
    flex: 1,
    backgroundColor: tailwindLikeColorPallette.orange[400],
    paddingVertical: 12,
    minHeight: 36,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: appColorPallette.buttonMainPallete[500],
    paddingVertical: 8,
    justifyContent: "center",
    borderRadius: 8,
    alignItems: "center",
  },
  buttonTextPrimary: {
    color: appColorPallette.mainColorPallete[100],
    fontWeight: "600",
    fontSize: 14,
    lineHeight: 16,
    includeFontPadding: false,
    textAlign: "center",
  },

  buttonTextSecondary: {
    color: appColorPallette.buttonSecondaryPallete[500],
    fontWeight: "600",
    fontSize: 14,
    lineHeight: 16,
    includeFontPadding: false,
    textAlign: "center",
  },
  modalBackground: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    alignItems: "center",
    backdropFilter: "blur(1px)",
  },
  modalContent: {
    width: 250,
    padding: 20,
    backgroundColor: "white",
    borderRadius: 12,
    elevation: 5, // Android shadow
    shadowColor: "#000", // iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  modalContentInput: {
    borderRadius: 8,
    borderColor: appColorPallette.mainColorPallete[600],
    borderWidth: 1,
    padding: 4,
    marginBottom: 12,
  },
  line: {
    borderBottomColor: "#bbb",
    borderBottomWidth: StyleSheet.hairlineWidth * 5, // thinnest line supported
    marginBottom: 10,
  },
  cardTitleText: {
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 8,
  },
  scrollViewBox: {
    borderWidth: 0,
    borderColor: "transparent",
    backgroundColor: "transparent",
    borderRadius: 0,
    shadowColor: "transparent",
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
    padding: 0,
    height: undefined,
  },

  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 24,
    backgroundColor: "transparent",
  },

  quickActionsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },

  quickActionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  quickActionBtnSecondary: {
    // subtle secondary look
    borderColor: "#E6E6E6",
    backgroundColor: "#FAFAFA",
  },

  quickActionTextSecondary: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
  },

  sectionHeaderRow: {
    marginTop: 16,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1C1C1E",
  },

  sectionCounter: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "#F2F2F7",
    fontSize: 12,
    fontWeight: "700",
    color: "#555",
  },

  filterChipsRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#468189",
    backgroundColor: "transparent",
  },

  chipSelected: {
    backgroundColor: "#468189",
  },

  chipText: {
    fontSize: 12,
    color: "#468189",
    fontWeight: "500",
  },

  chipTextSelected: {
    color: "#fff",
    fontWeight: "700",
  },

  cardsWrapper: {
    marginTop: 0,
  },

  emptyBox: {
    borderWidth: 0,
    backgroundColor: "transparent",
    borderRadius: 0,
    padding: 8,
    marginTop: 4,
  },

  emptyTitle: {
    fontSize: 15,
    marginBottom: 4,
    fontWeight: "700",
    color: "#1C1C1E",
  },

  emptyDesc: {
    fontSize: 13,
    color: "#6B7280",
  },

  managerBtnWrap: {
    marginTop: 16,
    marginBottom: 8,
    alignItems: "center",
  },

  managerBtn: {
    width: "100%",
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "#fdf5c3",
  },

  managerBtnText: {
    color: "#031926",
    fontSize: 14,
    fontWeight: "600",
  },

  dayCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 12,
    elevation: 2,
  },

  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },

  rowFix: {
    // tiny vertical spacing like calendar list
  },

  iconFix: {
    marginRight: 6,
    color: "#031926",
  },

  textFix: {
    color: "#031926",
    fontSize: 14,
  },

  textPadRight40: {
    paddingRight: 40,
  },

  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
    marginVertical: 8,
  },

  actionFooterBtn: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionFooterText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333333",
  },
  signOutBtn: {
    backgroundColor: "#468189",
    width: "100%",
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },

  actionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  editBtn: {
    backgroundColor: "#468189",
    borderColor: "#468189",
  },

  editBtnOutline: {
    backgroundColor: "transparent",
    borderColor: "#468189",
  },

  disabledBtn: {
    backgroundColor: "#F2F2F7",
    borderColor: "#E5E5EA",
  },

  actionText: {
    fontWeight: "700",
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E5EA",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#323232",
  },
  trigger: {
    backgroundColor: "#fff",
    borderColor: "#e5e5e5",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  triggerDisabled: {
    opacity: 0.6,
  },
  triggerLeft: {
    flexDirection: "column",
    flex: 1,
    gap: 2,
  },
  placeholder: {
    fontSize: 12,
    color: "#737373",
  },
  currentValue: {
    fontSize: 14,
    color: "#171717",
    fontWeight: "600",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    position: "absolute",
    left: 16,
    right: 16,
    top: 120,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#262626",
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 8,
  },
  athleteDivider: {
    height: 1,
    backgroundColor: "#f4f4f5",
    marginBottom: 4,
  },
  item: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  itemSelected: {
    backgroundColor: "#EEF6F7",
  },
  itemText: {
    fontSize: 15,
    color: "#111827",
  },
  itemTextSelected: {
    color: "#2f5c61",
    fontWeight: "700",
  },
  emptyWrap: {
    paddingHorizontal: 10,
    paddingVertical: 16,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: "#737373",
  },
});

export default styles;
export { appColorPallette, tailwindLikeColorPallette, uiSizes };
export const DOTS = [
  { color: "#F59E0B" },
  { color: "#3B82F6" },
  { color: "#FF6B6B" },
];
export const liveTrackingStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  connectedContainer: {
    flex: 1,
  },
  connectedHeader: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#e8f5e8",
    borderRadius: 10,
  },
  headerButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    gap: 8,
  },
  addButton: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonText: {
    color: "white",
    fontWeight: "600",
    textAlign: "center",
    width: "100%",
  },
  connectedTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2e7d32",
    flex: 1,
  },
  disconnectButton: {
    backgroundColor: "#f44336",
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  disconnectButtonText: {
    color: "white",
    fontWeight: "600",
    textAlign: "center",
    width: "100%",
  },
  dataGrid: {
    flex: 1,
    marginTop: 10,
    paddingBottom: 96,
  },
  dataRow: {
    flexDirection: "row",
    marginBottom: 15,
  },
  dataItem: {
    flex: 1,
    backgroundColor: "white",
    padding: 15,
    marginHorizontal: 5,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dataLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 5,
  },
  dataValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  buttonContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  button: {
    backgroundColor: "#468189",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  scanningButton: {
    backgroundColor: "#ff9800",
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "white",
    borderRadius: 15,
    width: "90%",
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 20,
    color: "#666",
  },
  modalContent: {
    padding: 20,
  },
  scanStatusText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 5,
  },
  deviceCountText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
    marginBottom: 20,
  },
  modalDeviceList: {
    maxHeight: 300,
  },
  modalDeviceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    backgroundColor: "#f8f8f8",
    borderRadius: 10,
    marginBottom: 10,
  },
  modalDeviceInfo: {
    flex: 1,
  },
  modalDeviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  modalDeviceId: {
    fontSize: 12,
    color: "#666",
  },
  modalConnectButton: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  modalConnectButtonText: {
    color: "white",
    fontWeight: "600",
  },
  noDevicesText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    fontStyle: "italic",
  },
  devicesList: {
    marginBottom: 20,
  },
  deviceItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  disconnectBtn: {
    backgroundColor: "#f44336",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  disconnectBtnText: {
    color: "white",
    fontWeight: "600",
  },
  footerContainer: {
    paddingTop: 8,
    paddingBottom: 12,
  },
});

