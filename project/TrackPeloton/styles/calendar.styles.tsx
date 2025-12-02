import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 70,
    backgroundColor: '#fafafa',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  screenTitle: { fontSize: 18, fontWeight: '700' },
  addBtn: {
    backgroundColor: '#468189',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 15,
  },
  addBtnText: { color: '#fff', fontWeight: '700' },

  dayHeader: { fontWeight: '700', fontSize: 16, color: '#222' },
  dayCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: { fontWeight: '700', marginBottom: 6 },
  cardRow: { marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { paddingVertical: 4, paddingHorizontal: 12, borderRadius: 8 },
  deleteBtn: { backgroundColor: '#468189' },
  editBtn: { backgroundColor: '#FFF9D0' },
  actionText: { fontWeight: '600' },

  sheet: { flex: 1, backgroundColor: '#fff' },
  sheetHeader: {
    paddingHorizontal: 12,
    paddingTop: 40,
    paddingBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancel: { color: 'black', fontWeight: '700' },
  save: { color: 'black', fontWeight: '700' },

  timeHalf: {
    flex: 1,
  },

  fieldBlock: { paddingHorizontal: 12, paddingBottom: 20 },
  lineLeft: { marginVertical: 10, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    gap: 8,
  },
  label: { width: 110, color: '#031926', flex: 0 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 8,
    backgroundColor: '#fff',
  },
  repeatToggle: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#f2f2f2',
  },
  repeatToggleOn: { backgroundColor: '#468189' },
  repeatToggleOff: { backgroundColor: '#f2f2f2' },
  repeatToggleTextOn: { color: '#ffffff' },
  repeatToggleTextOff: { color: '#031926' },
  smallBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#eee',
    borderRadius: 6,
  },
  timeDash: { marginHorizontal: 4, marginTop: 12 },

  miniInput: {
    width: 35,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    backgroundColor: '#fff',
    textAlign: 'center',
    fontWeight: '600',
    color: '#031926',
  },
  unitText: {
    color: '#031926',
  },

  repeatHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  // scope modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  scopeCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
  scopeTitle: { fontWeight: '700', fontSize: 16, marginBottom: 4 },
  scopeSub: { color: '#031926' },
  scopeBtn: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  scopeBtnText: { fontWeight: '600', textAlign: 'center' },

  savedAlert: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#333',
    alignItems: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#EFEFEF',
    marginVertical: 10,
  },

  rowFix: { flexDirection: 'row', alignItems: 'flex-start' },
  iconFix: { marginRight: 8, marginTop: 2 },
  textFix: {
    flex: 1,
    paddingRight: 12,
    lineHeight: 18,
    includeFontPadding: false,
  },

  textPadRight40: { paddingRight: 10 },

  teamBadgeContainer: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamBadgeText: {
    fontWeight: '600',
    color: '#ffffff',
    paddingVertical: 4,
  },
});

export default styles;
