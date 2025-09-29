import {
  addDocument,
  DB_COLLECTION_USERS,
  deleteDocument,
  getDocuments,
  updateDocument,
} from "@/firebase/firestoreFunctions";
import styles from "@/styles/athlete-manager.style";
import { FirebaseAthleteUser } from "@/types/auth";
import { Team, TeamMember } from "@/types/teams";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  doc,
  getFirestore,
  query,
  Timestamp,
  where,
  writeBatch,
} from "@react-native-firebase/firestore";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function AthleteManagerScreen() {
  const router = useRouter();

  // Teams
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  // Create Team modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamColor, setNewTeamColor] = useState<string>("");
  const [newTeamDesc, setNewTeamDesc] = useState<string>("");

  // Edit mode (per card)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState<string>("#468189");
  const [editingDesc, setEditingDesc] = useState<string>("");

  const PALETTE = ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd"];

  const [teamDescDraft, setTeamDescDraft] = useState("");
  const [teamColorDraft, setTeamColorDraft] = useState("#468189");

  // Members
  const [allAthletes, setAllAthletes] = useState<FirebaseAthleteUser[]>([]);
  const assigned = useMemo(
    () =>
      allAthletes.filter((a) =>
        Array.isArray(a.teamId)
          ? a.teamId.includes(selectedTeamId ?? "")
          : a.teamId === selectedTeamId
      ),
    [allAthletes, selectedTeamId]
  );
  const unassigned = useMemo(
    () => allAthletes.filter((a) => a.teamId == null),
    [allAthletes]
  );

  // UI
  const [loading, setLoading] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);

  // Team Modal
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showUnassignedPanel, setShowUnassignedPanel] = useState(false);

  // Init
  useEffect(() => {
    (async () => {
      try {
        await Promise.all([reloadTeams(), reloadAllAthletes()]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ---- Firestore: Teams ----
  async function reloadTeams() {
    const snap = await getDocuments<Team>("teams");
    const list: Team[] = snap.map((d) => ({
      ...d,
      color: d.color ?? "#468189",
      description: d.description ?? "",
    }));
    setTeams(list);
    if (!selectedTeamId && list.length) setSelectedTeamId(list[0].id);
  }

  async function createTeam() {
    const name = newTeamName.trim();
    if (!name) return;
    if (!newTeamColor) {
      Alert.alert("Pick a color", "Please select a team color.");
      return;
    }

    await addDocument<Team>(
      {
        id: "",
        name,
        color: newTeamColor,
        description: newTeamDesc || "",
        coachId: "coach-placeholder",
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      },
      "teams"
    );

    setNewTeamName("");
    setNewTeamColor("");
    setNewTeamDesc("");
    setShowCreateModal(false);
    await reloadTeams();
  }

  function startEdit(team: Team) {
    setEditingTeamId(team.id);
    setEditingName(team.name);
    setEditingColor(team.color ?? "#468189");
    setEditingDesc(team.description ?? "");
  }

  async function saveEdit(teamId: string) {
    const name = editingName.trim();
    if (!name) return cancelEdit();
    await updateDocument<Team>(
      //@ts-ignore
      {
        id: teamId,
        name: name,
        color: editingColor,
        description: editingDesc || "",
        updatedAt: Timestamp.now(),
      },
      "teams"
    );

    cancelEdit();
    await reloadTeams();
  }

  function cancelEdit() {
    setEditingTeamId(null);
    setEditingName("");
  }

  async function removeTeamFromFirestore(teamId: string) {
    Alert.alert(
      "Delete team?",
      "This will remove the team and unassign its athletes.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              // 1) read all members of the team
              const membersSnap = await getDocuments<TeamMember>(
                "users",
                query(DB_COLLECTION_USERS, where("teamId", "==", teamId))
              );

              // 2) update all members to set teamId to null (unassigned)
              const batch = writeBatch(getFirestore());
              membersSnap.forEach((d) => {
                batch.update(doc(getFirestore(), "users", d.id), {
                  teamId: null,
                  updatedAt: Timestamp.now(),
                });
              });
              await batch.commit();

              // 3) delete the team document
              await deleteDocument({ id: teamId }, "teams");

              // 4) update state
              if (selectedTeamId === teamId) {
                setSelectedTeamId(null);
                setShowTeamModal(false);
                setShowUnassignedPanel(false);
              }
              await Promise.all([reloadTeams(), reloadAllAthletes()]);
            } catch (e) {
              console.error("Failed to delete team & unassign members", e);
              Alert.alert(
                "Error",
                "Failed to delete the team. Please try again."
              );
            }
          },
        },
      ]
    );
  }

  // ---- Firestore: Athletes ----
  async function reloadAllAthletes() {
    setLoadingMembers(true);
    try {
      const qAth = query(
        DB_COLLECTION_USERS,
        where("role", "in", ["athlete", "ATHLETE"])
      );
      const list = await getDocuments<FirebaseAthleteUser>("users", qAth);
      const normalized = list.map((u) => ({
        ...u,
        name: u.displayName ?? "",
      }));
      setAllAthletes(normalized);
    } finally {
      setLoadingMembers(false);
    }
  }

  function ColorPalette({
    value, onChange,
  }: { value: string; onChange: (c:string)=>void }) {
    return (
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        {PALETTE.map(c => (
          <TouchableOpacity
            key={c}
            onPress={() => onChange(c)}
            style={{
              width: 28, height: 28, borderRadius: 14, backgroundColor: c,
              borderWidth: value === c ? 2 : 0, borderColor: "#333"
            }}
          />
        ))}
      </View>
    );
  }

  useEffect(() => {
    if (selectedTeam) {
      setTeamDescDraft(selectedTeam.description ?? "");
      setTeamColorDraft(selectedTeam.color ?? "#468189");
    }
  }, [selectedTeam, showTeamModal]);

  async function assignUser(userId: string) {
    if (!selectedTeamId) return;


    await updateDocument<FirebaseAthleteUser>(
      //@ts-ignore
      { id: userId, teamId: selectedTeamId, updatedAt: Timestamp.now() },
      "users"
    );
    await reloadAllAthletes();
  }

  async function unassignUser(userId: string) {

    await updateDocument<FirebaseAthleteUser>(
      //@ts-ignore
      {
        id: userId,
        teamId: null,
        updatedAt: Timestamp.now(),
      },
      "users"
    );
    await reloadAllAthletes();
  }

  // ---- Modal helpers ----
  function openTeamModal(teamId: string) {
    setSelectedTeamId(teamId);
    setShowUnassignedPanel(false);
    setShowTeamModal(true);
  }
  function closeTeamModal() {
    setShowTeamModal(false);
  }

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) || null,
    [teams, selectedTeamId]
  );

  if (loading) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator />
        <Text style={styles.dimText}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      {/* Back button row */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => router.replace("/")}
          style={styles.headerBackBtn}
        >
          <Text style={styles.headerBackText}>
            {" "}
            <MaterialCommunityIcons name="arrow-left" size={17} /> Back to
            Dashboard
          </Text>
        </TouchableOpacity>
      </View>

      {/* Title + Add row */}
      <View style={styles.headerTitleWrap}>
        <Text style={styles.headerTitle}>Team List</Text>
        <TouchableOpacity
          onPress={() => setShowCreateModal(true)}
          style={styles.headerAddBtn}
        >
          <Text style={styles.headerAddText}>＋</Text>
        </TouchableOpacity>
      </View>

      {/* Team list */}
      {teams.length ? (
        <FlatList
          data={teams}
          keyExtractor={(t) => t.id}
          ItemSeparatorComponent={() => <View style={styles.sep8} />}
          renderItem={({ item }) => {
            const active = selectedTeamId === item.id;
            const isEditing = editingTeamId === item.id;

            return (
              <View style={[styles.teamCard, active && styles.teamCardActive]}>
              {isEditing ? (
                //---------------------editing mode
                <View style={styles.cardEdit}>
                  <Text style={styles.modalLabel}>Team Name</Text>
                  <TextInput
                    value={editingName}
                    onChangeText={setEditingName}
                    placeholder="Team name"
                    autoFocus
                    style={styles.teamNameInput}
                  />

                  <Text style={styles.modalLabel}>Team color</Text>
                  <ColorPalette value={editingColor} onChange={setEditingColor} />

                  <Text style={styles.modalLabel}>Description</Text>
                  <TextInput
                    value={editingDesc}
                    onChangeText={setEditingDesc}
                    placeholder="Team description"
                    style={[styles.teamNameInput, { height: 80, textAlignVertical: "top" }]}
                    multiline
                  />

                  <View style={styles.editBtnsRow}>
                    <TinyBtn label="Save"   kind="filled" onPress={() => saveEdit(item.id)} />
                    <TinyBtn label="Delete" kind="filled" onPress={() => removeTeamFromFirestore(item.id)} />
                    <TinyBtn label="Cancel" onPress={cancelEdit} />
                  </View>
                </View>
              ) : (
                //-----------------------------view mode
                <View style={[styles.teamRow, { alignItems: "center", justifyContent: "space-between" }]}>
                  <TouchableOpacity
                    onPress={() => setSelectedTeamId(item.id)}
                    style={[styles.teamNameTap, { flexDirection: "row", alignItems: "center"}]}
                  >
                      <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: item.color ?? "#468189",
                        marginRight: 8,
                      }}
                    />
                    <Text style={styles.teamNameText} numberOfLines={1} ellipsizeMode="tail">
                      {item.name}
                    </Text>
                  </TouchableOpacity>

                  <View style={[styles.tinyBtnsRow, { flexShrink: 0, flexDirection: "row", gap: 8 }]}>
                    <TinyBtn label="View team" onPress={() => openTeamModal(item.id)} />
                    <TinyBtn label="Edit"      onPress={() => startEdit(item)} />
                  </View>
                </View>
              )}
            </View>

            );
          }}
        />
      ) : (
        <Text style={styles.noTeamsText}>No teams</Text>
      )}

      {/* Create Team Modal */}
      <Modal visible={showCreateModal} animationType="fade" transparent>
        <View style={styles.modalScrimCenter}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create a new team</Text>
            <TextInput
              placeholder="Team name"
              value={newTeamName}
              onChangeText={setNewTeamName}
              style={styles.modalInput}
            />

            <Text style={styles.modalLabel}>Team color</Text>
            <ColorPalette value={newTeamColor} onChange={setNewTeamColor} />

            <TouchableOpacity
              onPress={createTeam}
              style={[styles.btnFilled, { opacity: newTeamName.trim() && newTeamColor ? 1 : 0.4 }]}
              disabled={!newTeamName.trim() || !newTeamColor}
            >
              <Text style={styles.btnFilledText}>Create</Text>
            </TouchableOpacity>


            <Text style={styles.modalLabel}>Description (optional)</Text>
            <TextInput
              placeholder="Team description"
              value={newTeamDesc}
              onChangeText={setNewTeamDesc}
              style={[styles.modalInput, { height: 80, textAlignVertical: "top" }]}
              multiline
            />

            <Text style={styles.sectionTitle}>Team Description</Text>
            <TextInput
              placeholder="Add a short note about this team"
              value={teamDescDraft}
              onChangeText={setTeamDescDraft}
              style={[styles.modalInput, { height: 80, textAlignVertical: "top" }]}
              multiline
            />

            {/* allow color change here */}
            <Text style={styles.modalLabel}>Team color</Text>
            <ColorPalette value={teamColorDraft} onChange={setTeamColorDraft} />

            <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 8 }}>
              <TouchableOpacity
                style={styles.btnFilled}
                onPress={async () => {
                  if (!selectedTeam) return;
                  await updateDocument<Team>(
                    // @ts-ignore
                    {
                      id: selectedTeam.id,
                      description: teamDescDraft,
                      color: teamColorDraft,
                      updatedAt: Timestamp.now(),
                    },
                    "teams"
                  );
                  await reloadTeams();
                  Alert.alert("Saved", "Team details updated.");
                }}
              >
                <Text style={styles.btnFilledText}>Save</Text>
              </TouchableOpacity>
            </View>


            <View style={styles.modalBtnsRow}>
              <TouchableOpacity
                onPress={() => setShowCreateModal(false)}
                style={styles.btnOutline}
              >
                <Text style={styles.btnOutlineText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={createTeam} style={styles.btnFilled}>
                <Text style={styles.btnFilledText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Team Detail Modal (Assigned / Unassigned) */}
      <Modal visible={showTeamModal} animationType="slide" transparent>
        <View style={styles.modalScrimBottom}>
          <View style={styles.sheetCard}>
            {/* Modal header */}
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>
                {selectedTeam ? selectedTeam.name : "Team"}
              </Text>
              <TouchableOpacity
                onPress={closeTeamModal}
                style={styles.sheetCloseBtn}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color="#031926"
                />
              </TouchableOpacity>
            </View>
            <View>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={[styles.emptyText, { marginBottom: 12 }]}>
                {selectedTeam?.description || "No description provided."}
              </Text>
            </View>


            {/* Scrollable area */}
            <View style={styles.sheetBody}>
              <Text style={styles.sectionTitle}>Athlete List</Text>
              {loadingMembers ? (
                <ActivityIndicator />
              ) : assigned.length ? (
                <FlatList
                  data={assigned}
                  keyExtractor={(m) => m.id}
                  ItemSeparatorComponent={() => <View style={styles.sep8} />}
                  renderItem={({ item }) => (
                    <MemberRow item={item}>
                      <TinyIconBtn
                        icon="minus"
                        onPress={() => unassignUser(item.id)}
                      />
                    </MemberRow>
                  )}
                />
              ) : (
                <Text style={styles.emptyText}>No athletes in this team.</Text>
              )}

              {/* Unassigned */}
              {showUnassignedPanel && (
                <View style={styles.unassignedBox}>
                  <Text style={styles.sectionTitle}>Unassigned Athletes</Text>
                  {loadingMembers ? (
                    <ActivityIndicator />
                  ) : unassigned.length ? (
                    <FlatList
                      data={unassigned}
                      keyExtractor={(m) => m.id}
                      ItemSeparatorComponent={() => (
                        <View style={styles.sep8} />
                      )}
                      renderItem={({ item }) => (
                        <MemberRow item={item}>
                          <TinyIconBtn
                            icon="plus"
                            onPress={() => assignUser(item.id)}
                          />
                        </MemberRow>
                      )}
                    />
                  ) : (
                    <Text style={styles.emptyText}>
                      No unassigned athletes.
                    </Text>
                  )}
                </View>
              )}
            </View>

            {/* Bottom fixed button */}
            <View style={styles.sheetFooter}>
              <TouchableOpacity
                onPress={() => setShowUnassignedPanel((v) => !v)}
                style={styles.tinyBtn}
              >
                <Text style={styles.tinyBtnOutlineText}>
                  {showUnassignedPanel
                    ? "Hide unassigned athletes"
                    : "Assign athletes"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** Tiny button */
function TinyBtn({
  label,
  onPress,
  kind = "outline",
}: {
  label: string;
  onPress: () => void;
  kind?: "outline" | "filled";
}) {
  const filled = kind === "filled";
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.tinyBtn,
        filled ? styles.tinyBtnFilled : styles.tinyBtnOutline,
      ]}
    >
      <Text
        style={filled ? styles.tinyBtnFilledText : styles.tinyBtnOutlineText}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/** + / − icon button */
function TinyIconBtn({
  icon,
  onPress,
}: {
  icon: "plus" | "minus";
  onPress: () => void;
}) {
  const iconName = icon === "plus" ? "plus" : "minus";
  const colorStyle = icon === "plus" ? styles.iconPlus : styles.iconMinus;
  return (
    <TouchableOpacity onPress={onPress} style={[styles.iconBtn, colorStyle]}>
      <MaterialCommunityIcons
        name={iconName}
        size={16}
        color={colorStyle.color as string}
      />
    </TouchableOpacity>
  );
}

/** Common member row */
function MemberRow({
  item,
  children,
}: {
  item: FirebaseAthleteUser;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.memberCard}>
      <View style={styles.memberRow}>
        <MaterialCommunityIcons
          name="account"
          size={18}
          color="#031926"
          style={styles.memberIcon}
        />
        <View style={styles.memberTextWrap}>
          <Text style={styles.memberName}>
            {item.name || "Unnamed Athlete"}
          </Text>
          <Text style={styles.memberEmail}>{item.email || "-"}</Text>
        </View>
        {children}
      </View>
    </View>
  );
}
