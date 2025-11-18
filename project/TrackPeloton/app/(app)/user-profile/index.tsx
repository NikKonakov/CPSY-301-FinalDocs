import * as React from "react";
import { ScrollView, View, Switch, Alert, ActivityIndicator, Modal, TextInput } from "react-native";
import { useDisplayUser } from "@/firebase/hooks/useDisplayUser";
import { useSession } from "@/context/authContext";
import { UserHeader } from "@/components/UserHeader";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { PencilIcon, ShieldIcon, LogOutIcon } from "lucide-react-native";
import { updateAuthUserNameByEmail } from "@/firebase/firestoreFunctions";

export default function UserProfileScreen() {
  const { user, loading, error, refresh } = useDisplayUser();
  const [darkMode, setDarkMode] = React.useState(false);
  const [notifications, setNotifications] = React.useState(true);
  const { signOut } = useSession();
  const [signingOut, setSigningOut] = React.useState(false);

  // ------- Edit Name ------- //
  const [isEditingName, setIsEditingName] = React.useState(false);
  const [nameInput, setNameInput] = React.useState("");
  const [savingName, setSavingName] = React.useState(false);

  // Pre-fill name input when user data is loaded
  React.useEffect(() => {
    if (user?.name) {
      setNameInput(user.name);
    }
  }, [user?.name]);

  async function handleSignOut() {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            try {
              setSigningOut(true);
              await signOut();
            } catch (e: any) {
              Alert.alert("Sign out failed", e?.message ?? "Unknown error");
            } finally {
              setSigningOut(false);
            }
          },
        },
      ],
      { cancelable: true }
    );
 }

 async function handleSaveName() {
  const trimmed = nameInput.trim();
  if (!trimmed) {
    Alert.alert("Invalid Name", "Name cannot be empty.");
    return;
  }
  if (!user) return;

  try {
    setSavingName(true);

    await updateAuthUserNameByEmail(user.email, trimmed);

    await refresh();

    Alert.alert("Success", "Name updated successfully.");
    setIsEditingName(false);
  } catch (e: any) {
    Alert.alert("Update Failed", e?.message ?? "Unknown error");
  } finally {
    setSavingName(false);
  }
  }

  if (loading) return <Text className="p-4">Loading profile…</Text>;
  if (error) return <Text className="p-4 text-red-500">{error}</Text>;
  if (!user) return <Text className="p-4">No user found</Text>;

  return (
    <>
      {/* Edit Name Modal */}
      <Modal
        visible={isEditingName}
        transparent
        animationType="fade"
        onRequestClose={() => !savingName && setIsEditingName(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/40">
          <View className="w-11/12 rounded-2xl bg-white p-4">
            <Text className="mb-2 text-base font-semibold">Edit name</Text>
            <Text className="mb-3 text-xs text-black/60">
              This name will be shown to your team.
            </Text>

            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Enter your name"
              autoFocus
              editable={!savingName}
              className="rounded-xl border border-black/10 px-3 py-2 text-sm"
            />

            <View className="mt-4 flex-row justify-end gap-2">
              <Button
                variant="ghost"
                className="px-3"
                onPress={() => setIsEditingName(false)}
                disabled={savingName}
              >
                <Text>Cancel</Text>
              </Button>
              <Button
                className="px-3"
                onPress={handleSaveName}
                disabled={savingName || !nameInput.trim()}
              >
                {savingName ? <ActivityIndicator /> : <Text>Save</Text>}
              </Button>
            </View>
          </View>
        </View>
      </Modal>
      
    <ScrollView contentContainerStyle={{ padding: 12 }}>
      <UserHeader
        name={user.name}
        email={user.email}
        role={user.role}
        photoUrl={user.photoUrl}
        teamName={user.teamName}
      />

      {/* Quick actions */}
      <View className="mt-4 flex-row gap-3">
        <Button
          variant="outline"
          className="flex-1"
          onPress={() => setIsEditingName(true)}
        >
          <Icon as={PencilIcon} className="size-4" />
          <Text>Edit Name</Text>
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onPress={() => {
            // TODO: connect to privacy settings handler
          }}
        >
          <Icon as={ShieldIcon} className="size-4" />
          <Text>Privacy</Text>
        </Button>
      </View>

      {/* Settings card */}
      <View className="mt-4 rounded-2xl border border-black/10 bg-white p-4">
      <Text className="mb-3 text-base font-semibold">Settings</Text>

      <SettingRow
          label="Dark Mode"
          value={darkMode}
          onValueChange={(v) => {
          setDarkMode(v);
          // TODO: apply theme
          }}
      />

      <Divider />

      <SettingRow
          label="Notifications"
          value={notifications}
          onValueChange={(v) => {
          setNotifications(v);
          // TODO: apply notification settings
          }}
      />
      </View>

      {/* Secondary actions */}
      <View className="mt-4">
        <Button
          variant="ghost"
          className="justify-start gap-2 rounded-xl"
          onPress={handleSignOut}
          disabled={signingOut}
        >
          <Icon as={LogOutIcon} className="size-5" />
          {signingOut ? <ActivityIndicator /> : <Text>Sign Out</Text>}
        </Button>
      </View>
    </ScrollView>
    </>
  );
}

function SettingRow({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View className="flex-row items-center justify-between py-2">
      <View className="max-w-[75%]">
        <Text className="text-sm font-medium">{label}</Text>
        {!!description && (
          <Text className="text-xs text-black/60 mt-0.5">{description}</Text>
        )}
      </View>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

function Divider() {
  return <View className="my-2 h-px bg-black/10" />;
}