import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16, backgroundColor: '#fff' },

  // header
  headerRow: {
    marginBottom: 8,
    marginTop: 40,
  },

  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  headerBackBtn: {
    backgroundColor: 'transparent',
    marginBottom: 8,
  },

  headerBackText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#468189',
  },

  headerTitle: { fontSize: 20, fontWeight: '700', color: '#031926' },
  headerAddBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#468189',
  },
  headerAddText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },

  // list separators
  sep8: { height: 8 },

  // empty / loader
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  dimText: { marginTop: 8, color: '#666' },
  noTeamsText: { color: '#6B7280', marginBottom: 8 },

  // team card
  teamCard: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  teamCardActive: { borderColor: '#468189', backgroundColor: '#F0F6F7' },
  teamRow: { gap: 10, flexDirection: 'row', alignItems: 'center' },
  teamNameTap: { flex: 1, paddingRight: 12 },
  teamNameText: { fontWeight: '700', color: '#031926' },
  teamNameInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },

  // tiny buttons
  tinyBtnsRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  tinyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#468189',
  },
  tinyBtnOutline: { borderColor: '#468189', backgroundColor: 'transparent' },
  tinyBtnFilled: { borderColor: '#468189', backgroundColor: '#468189' },
  tinyBtnOutlineText: { color: '#468189', fontWeight: '700', fontSize: 12 },
  tinyBtnFilledText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  // modal (center)
  modalScrimCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    color: '#031926',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    color: '#031926',
  },
  modalBtnsRow: { flexDirection: 'row', gap: 8 },
  btnOutline: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#468189',
  },
  btnOutlineText: { color: '#468189', fontWeight: '700' },
  btnFilled: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#468189',
  },
  btnFilledText: { color: '#fff', fontWeight: '700' },

  // sheet modal (bottom)
  modalScrimBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    height: '92%',
    maxHeight: '96%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
  },
  sheetBody: {
    flex: 1,
    gap: 8,
    paddingBottom: 8,
  },

  sheetFooter: {
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    alignItems: 'flex-start',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', flex: 1, color: '#031926' },
  sheetCloseBtn: { padding: 6 },

  // sections
  sectionTitle: { fontWeight: '700', marginBottom: 6, color: '#031926' },
  emptyText: { color: '#6B7280' },
  assignRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  unassignedBox: { marginTop: 12 },

  // member row
  memberCard: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
  },
  memberRow: { flexDirection: 'row', alignItems: 'center' },
  memberIcon: { marginRight: 6 },
  memberTextWrap: { flex: 1 },
  memberName: { fontWeight: '700', color: '#031926' },
  memberEmail: { color: '#6B7280', fontSize: 12 },

  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#031926',
    marginBottom: 6,
  },

  cardEdit: {
    flexDirection: 'column',
    gap: 8,
  },

  editBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },

  // icon btn (+ / −)
  iconBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  iconPlus: { borderColor: '#468189', color: '#468189' },
  iconMinus: { borderColor: '#B91C1C', color: '#B91C1C' },
});

export default styles;
