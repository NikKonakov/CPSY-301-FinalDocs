import {
  addDocument,
  DB,
  DB_COLLECTION_TEAMS,
  DB_COLLECTION_USERS,
  deleteDocument,
  updateDocument,
} from "@/firebase/firestoreFunctions";
import styles from "@/styles/athlete-manager.style";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { serverTimestamp, writeBatch } from "@react-native-firebase/firestore";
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

type Athlete = {
  id: string;
  displayName?: string;
  email?: string;
  role?: string;
  teamId: string | null;
};

type Team = {
  id: string;
  name: string;
  createdAt?: any;
  updatedAt?: any;
};

export default function AthleteManagerScreen() {
  const router = useRouter();

  // Teams
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  // Create Team modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");

  // Edit mode (per card)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  // Members
  const [allAthletes, setAllAthletes] = useState<Athlete[]>([]);
  const assigned = useMemo(
    () => allAthletes.filter((a) => a.teamId === selectedTeamId),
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
    const snap = await DB_COLLECTION_TEAMS.get();
    const list: Team[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as any),
    }));
    setTeams(list);
    if (!selectedTeamId && list.length) setSelectedTeamId(list[0].id);
  }

  async function createTeam() {
    const name = newTeamName.trim();
    if (!name) return;
    // await addDoc(collection(db, "teams"), {
    //   name,
    //   createdAt: serverTimestamp(),
    //   updatedAt: serverTimestamp(),
    // });

    addDocument(
      {
        name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      "teams"
    );

    setNewTeamName("");
    setShowCreateModal(false);
    await reloadTeams();
  }

  function startEdit(team: Team) {
    setEditingTeamId(team.id);
    setEditingName(team.name);
  }

  async function saveEdit(teamId: string) {
    const name = editingName.trim();
    if (!name) return cancelEdit();
    // await updateDoc(doc(db, "teams", teamId), {
    //   name,
    //   updatedAt: serverTimestamp(),
    // });

    await updateDocument(
      { name, updateAt: serverTimestamp(), id: teamId },
      "teams"
    );

    cancelEdit();
    await reloadTeams();
  }

  function cancelEdit() {
    setEditingTeamId(null);
    setEditingName("");
  }

  async function removeTeam(teamId: string) {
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
              // const membersSnap = await getDocs(
              //   query(collection(db, "users"), where("teamId", "==", teamId))
              // );

              const membersSnap = await DB_COLLECTION_USERS.where(
                "teamId",
                "==",
                teamId
              ).get();

              // 2) update all members to set teamId to null (unassigned)
              const batch = writeBatch(DB);
              membersSnap.forEach((d) => {
                // batch.update(doc(db, "users", d.id), {
                //   teamId: null,
                //   updatedAt: serverTimestamp(),
                // });

                batch.update(DB_COLLECTION_TEAMS.doc(teamId), {
                  teamId: null,
                  updatedAt: serverTimestamp(),
                });
              });
              await batch.commit();

              // 3) delete the team document
              // await deleteDoc(doc(db, "teams", teamId));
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
      // const qAth = query(
      //   collection(db, "users"),
      //   where("role", "in", ["athlete", "ATHLETE"])
      // );
      // const snap = await getDocs(qAth);

      const snap = await DB_COLLECTION_USERS.where("role", "in", [
        "athlete",
        "ATHLETE",
      ]).get();

      const list: Athlete[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as any),
      }));
      setAllAthletes(list);
    } finally {
      setLoadingMembers(false);
    }
  }

  async function assignUser(userId: string) {
    if (!selectedTeamId) return;
    // await updateDoc(doc(db, "users", userId), {
    //   teamId: selectedTeamId,
    //   updatedAt: serverTimestamp(),
    // });

    await updateDocument(
      { id: userId, teamId: selectedTeamId, updatedAt: serverTimestamp() },
      "users"
    );
    await reloadAllAthletes();
  }

  async function unassignUser(userId: string) {
    // await updateDoc(doc(db, "users", userId), {
    //   teamId: null,
    //   updatedAt: serverTimestamp(),
    // });

    await updateDocument(
      {
        id: userId,
        teamId: null,
        updatedAt: serverTimestamp(),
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
                <View style={styles.teamRow}>
                  {/* Team name or editor */}
                  <TouchableOpacity
                    onPress={() => setSelectedTeamId(item.id)}
                    style={styles.teamNameTap}
                  >
                    {isEditing ? (
                      <TextInput
                        value={editingName}
                        onChangeText={setEditingName}
                        placeholder="Team name"
                        autoFocus
                        style={styles.teamNameInput}
                      />
                    ) : (
                      <Text style={styles.teamNameText}>{item.name}</Text>
                    )}
                  </TouchableOpacity>

                  {/* Buttons: View team / Edit */}
                  {!isEditing ? (
                    <View style={styles.tinyBtnsRow}>
                      <TinyBtn
                        label="View team"
                        onPress={() => openTeamModal(item.id)}
                      />
                      <TinyBtn label="Edit" onPress={() => startEdit(item)} />
                    </View>
                  ) : (
                    <View style={styles.tinyBtnsRow}>
                      <TinyBtn
                        label="Save"
                        kind="filled"
                        onPress={() => saveEdit(item.id)}
                      />
                      <TinyBtn
                        label="Delete"
                        kind="filled"
                        onPress={() => removeTeam(item.id)}
                      />
                      <TinyBtn label="Cancel" onPress={cancelEdit} />
                    </View>
                  )}
                </View>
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
  item: Athlete;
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
            {item.displayName || "Unnamed Athlete"}
          </Text>
          <Text style={styles.memberEmail}>{item.email || "-"}</Text>
        </View>
        {children}
      </View>
    </View>
  );
}
