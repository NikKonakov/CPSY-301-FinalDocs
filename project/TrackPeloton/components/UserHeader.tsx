import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Text } from "@/components/ui/text";
import { useTheme } from "@/context/themeContext";
import { cn } from "@/lib/utils";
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
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <View
      className={cn(
        "rounded-2xl p-4",
        isDark ? "bg-neutral-900 border border-white/10" : "bg-[#f6f7fb] border border-black/0"
      )}
    >
      <View className="flex-row items-center gap-4">
        <Avatar
          alt={`${name}'s avatar`}
          className={cn(
            "w-16 h-16 rounded-full overflow-hidden",
            isDark ? "border border-white/10" : "border border-black/5"
          )}
        >
          {photoUrl ? (
            <AvatarImage
              source={{ uri: photoUrl }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <AvatarFallback>
              <Text className={cn("text-xl", isDark ? "text-white" : "text-black")}>
                {name?.[0] ?? "U"}
              </Text>
            </AvatarFallback>
          )}
        </Avatar>

        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <Text
              className={cn(
                "text-xl font-semibold",
                isDark ? "text-white" : "text-black"
              )}
            >
              {name}
            </Text>

            {/* Role badge */}
            <View
              className={cn(
                "rounded-full px-2 py-0.5 border",
                isDark
                  ? "bg-neutral-800 border-white/10"
                  : "bg-white/70 border-black/10"
              )}
            >
              <Text
                className={cn(
                  "text-[11px] font-medium",
                  isDark ? "text-neutral-300" : "text-gray-600"
                )}
              >
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </Text>
            </View>
          </View>

          {!!email && (
            <Text
              className={cn(
                "mt-0.5 text-sm",
                isDark ? "text-neutral-400" : "text-black/60"
              )}
            >
              {email}
            </Text>
          )}

          {role === "athlete" && !!teamName && (
            <View
              className={cn(
                "rounded-full px-3 py-1 border mt-1",
                isDark
                  ? "bg-neutral-800 border-white/10"
                  : "bg-white/70 border-black/10"
              )}
              style={{ alignSelf: "flex-start"}}
            >
              <Text
                className={cn(
                  "text-xs font-medium",
                  isDark ? "text-neutral-300" : "text-black"
                )}
              >
                Team: {teamName}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}