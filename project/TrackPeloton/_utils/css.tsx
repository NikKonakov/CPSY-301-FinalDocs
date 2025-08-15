import { StyleSheet } from "react-native";

const ccsStyles = StyleSheet.create({
  topContainer: {
    flex: 1,
    backgroundColor: "#f8f8f8",
    paddingHorizontal: 16,
    paddingTop: 80,
    justifyContent: "center",
  },
  // Main container
  container: {
    flex: 1,
    backgroundColor: "#f8f8f8",
    paddingHorizontal: 16,
    paddingTop: 40,
  },

  // Greeting section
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
  greetingUser: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111",
  },
  userImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },

  // Card container
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },

  // Session title row
  sessionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  sessionTitleText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111",
    marginLeft: 8,
  },

  // Session details
  sessionDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  sessionDetailIcon: {
    marginRight: 6,
  },
  sessionDetailText: {
    fontSize: 14,
    color: "#555",
  },

  // Divider
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    marginVertical: 8,
  },

  // Coach note
  coachNote: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
  },
  coachNoteLabel: {
    fontWeight: "600",
    marginBottom: 4,
  },

  // Buttons row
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

  // Bottom navigation
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#fff",
  },
  bottomNavIcon: {
    width: 28,
    height: 28,
    tintColor: "#88a0a5",
  },
});

export default ccsStyles;
