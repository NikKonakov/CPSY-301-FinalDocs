import * as React from "react";
import { ScrollView, View, Switch, Alert, ActivityIndicator } from "react-native";
import { useDisplayUser } from "@/firebase/hooks/useDisplayUser";
import { useSession } from "@/context/authContext";
import { UserHeader } from "@/components/UserHeader";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { PencilIcon, ShieldIcon, LogOutIcon } from "lucide-react-native";

export default function UserProfileScreen() {
  const { user, loading, error } = useDisplayUser();
  const [darkMode, setDarkMode] = React.useState(false);
  const [notifications, setNotifications] = React.useState(true);
  const { signOut } = useSession();
  const [signingOut, setSigningOut] = React.useState(false);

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

  if (loading) return <Text className="p-4">Loading profile…</Text>;
  if (error) return <Text className="p-4 text-red-500">{error}</Text>;
  if (!user) return <Text className="p-4">No user found</Text>;

  return (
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
          onPress={() => {
            // TODO: connect to edit name handler
          }}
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