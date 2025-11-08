import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Text } from "@/components/ui/text";
import { View } from "react-native";

export function UserHeader({
  name,
  email,
  role,
  photoUrl,
  teamName,
}: {
  name: string;
  email: string;
  role: "coach" | "athlete" | "admin";
  photoUrl?: string | null;
  teamName?: string;
}) {

  return (
    <View className="rounded-2xl bg-[#f6f7fb] p-4">
      <View className="flex-row items-center gap-4">
        <Avatar
          alt={`${name}'s avatar`}
          className="w-16 h-16 rounded-full overflow-hidden border border-black/5"
        >
          {photoUrl ? (
            <AvatarImage
              source={{ uri: photoUrl }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <AvatarFallback>
              <Text className="text-xl">{name?.[0] ?? "U"}</Text>
            </AvatarFallback>
          )}
        </Avatar>

        <View className="flex-1">
            <View className="flex-row items-center gap-2">
                <Text className="text-xl font-semibold">{name}</Text>
                <View className="rounded-full border border-black/10 bg-white/70 px-2 py-0.5">
                <Text className="text-[11px] font-medium text-gray-600">
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                </Text>
                </View>
            </View>

              {!!email && (
                    <Text className="text-muted-foreground mt-0.5 text-sm">{email}</Text>
                )}

            {role === "athlete" && !!teamName && (
              <View className="rounded-full border border-black/10 bg-white/70 px-3 py-1">
                <Text className="text-xs font-medium">Team: {teamName}</Text>
              </View>
            )}
          </View>
      </View>
    </View>
  );
}