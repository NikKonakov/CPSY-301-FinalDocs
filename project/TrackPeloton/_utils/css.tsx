import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  topContainer: {
    flex: 1,
    backgroundColor: "#f8f8f8",
    paddingHorizontal: 16,
    paddingTop: 80,
  },
  container: {
    flex: 1,
    backgroundColor: "#f8f8f8",
    paddingHorizontal: 16,
    paddingTop: 40,
  },
  bottomContainer: {
    flex: 1,
    backgroundColor: "#f8f8f8",
    paddingHorizontal: 16,
    paddingTop: 40,
    paddingBottom: 120,
  },
  greetingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  greetingText: {
    fontSize: 16,
    color: "#555",
    fontWeight: "500",
  },
  headerText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111",
  },
  userImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  card: {
    backgroundColor: "#ffffffff",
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
    color: "#111",
  },
  sessionDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  sessionDetailText: {
    fontSize: 14,
    color: "#555",
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    marginVertical: 8,
  },
  coachNoteLabel: {
    fontWeight: "600",
    marginBottom: 4,
    color: "#333",
  },
  coachNote: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 8,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#4b7b7c",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#fdf5c3",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonTextPrimary: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
  buttonTextSecondary: {
    color: "#4b7b7c",
    fontWeight: "600",
    fontSize: 14,
  },
});

export default styles;
