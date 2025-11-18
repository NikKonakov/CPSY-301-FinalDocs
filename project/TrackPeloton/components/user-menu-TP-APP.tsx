import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Text } from "@/components/ui/text";
import { IS_TEST_LOGGING_ENABLED } from "@/constants/constants";
import { useSession } from "@/context/authContext";
import {
  logFirestoreCallSummary,
  resetFirestoreCallCounts,
} from "@/firebase/firestoreFunctions";
import { cn } from "@/lib/utils";
import { MOCK_USER } from "@/mock/constants";
import { FirebaseAuthUser } from "@/types/authTypes";
import { FontAwesome5, FontAwesome6 } from "@expo/vector-icons";
import { GoogleSignin, User } from "@react-native-google-signin/google-signin";
import type { TriggerRef } from "@rn-primitives/popover";
import { router, useSegments } from "expo-router";
import { LogOutIcon, PlusIcon, SettingsIcon } from "lucide-react-native";
import * as React from "react";
import { View } from "react-native";

export function UserMenu() {
  const popoverTriggerRef = React.useRef<TriggerRef>(null);
  const [user] = React.useState<User>(GoogleSignin.getCurrentUser() as User);

  const { signOut, session } = useSession();

  //Extra step to be sure that value would not be null
  const [sessionUser] = React.useState<FirebaseAuthUser>(() => {
    try {
      return JSON.parse(session as string);
    } catch (e) {
      console.error("[UserMenu] Failed to parse session:", e);
      return MOCK_USER; // Fallback to mock user if parsing fails
    }
  });
  // if (IS_TEST_LOGGING_ENABLED) {
  //   console.log("[UserMenu] Session user:", sessionUser);
  // }

  // const pathname = usePathname();
  // if (IS_TEST_LOGGING_ENABLED) {
  //   console.log("[UserMenu] Current Path is:", pathname);
  // }
  const segments = useSegments() as string[];
  if (IS_TEST_LOGGING_ENABLED) {
    console.log("[UserMenu] Current Segments are:", segments);
  }

  function switchLayouts() {
    if (segments.includes("(app-coach)")) {
      router.push("../(app-athlete)");
    }
    if (segments.includes("(app-athlete)")) {
      router.back();
    }
  }

  async function onSignOut() {
    popoverTriggerRef.current?.close();
    if (IS_TEST_LOGGING_ENABLED) {
      console.log("[UserMenu] Signing out user:", user.user.email);
    }
    signOut();
  }

  return (
    <Popover>
      <PopoverTrigger asChild ref={popoverTriggerRef}>
        <Button variant="ghost" size="icon" className="size-8 rounded-full">
          <UserAvatar user={user} className="size-14" />
        </Button>
        {/* <TouchableOpacity activeOpacity={0.8} style={{ borderRadius: 999 }}>
          <UserAvatar user={user} />
        </TouchableOpacity> */}
      </PopoverTrigger>
      <PopoverContent align="center" side="bottom" className="w-80 p-0">
        <View className="border-border gap-3 border-b p-3">
          <View className="flex-row items-center gap-3">
            <UserAvatar user={user} className="size-12" />
            <View className="flex-1">
              <Text className="font-medium leading-5">{user.user.name}</Text>
              <Text className="text-muted-foreground text-sm font-normal leading-4">
                Role:{" "}
                {sessionUser.role.charAt(0).toUpperCase() +
                  sessionUser.role.slice(1)}
              </Text>
              {user.user.email?.length ? (
                <Text className="text-muted-foreground text-sm font-normal leading-4">
                  {user.user.email}
                </Text>
              ) : null}
            </View>
          </View>
          <View className="flex-row flex-wrap gap-3 py-0.5">
            <Button
              variant="outline"
              size="sm"
              onPress={() => {
                  popoverTriggerRef.current?.close();
                  router.push("../(app)/user-profile");
              }}
            >
              <Icon as={SettingsIcon} className="size-4" />
              <Text>Manage Account</Text>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onPress={onSignOut}
            >
              <Icon as={LogOutIcon} className="size-4" />
              <Text>Sign Out</Text>
            </Button>
          </View>

          {sessionUser.role === "coach" && (
            <View className="flex flex-1 gap-1">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 border border-slate-100"
                onPress={() => {
                  switchLayouts();
                }}
              >
                <FontAwesome5 name="user-graduate" size={14} color="black" />
                <Text className="text-center text-sm">
                  {segments.includes("(app-athlete)")
                    ? "Go to Coach Side"
                    : "Go to Athlete Side"}
                </Text>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 border border-slate-100 mx-1"
                onPress={() => {
                  router.push({
                    pathname: "../athlete-manager",
                  });
                }}
              >
                <FontAwesome6 name="people-group" size={14} color="black" />
                <Text className="text-center text-sm">
                  Go To Athlete Manager
                </Text>
              </Button>
              {IS_TEST_LOGGING_ENABLED && (
                <View className="flex-row gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 border border-amber-300 bg-amber-50"
                    onPress={() => {
                      logFirestoreCallSummary();
                    }}
                  >
                    <Text className="text-center text-xs">📊 DB Stats</Text>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 border border-red-300 bg-red-50"
                    onPress={() => {
                      resetFirestoreCallCounts();
                    }}
                  >
                    <Text className="text-center text-xs">🔄 Reset</Text>
                  </Button>
                </View>
              )}
            </View>
          )}
        </View>

        <Button
          variant="ghost"
          size="lg"
          className="h-16 justify-start gap-3 rounded-none rounded-b-md px-3 sm:h-14"
          onPress={() => {
            // TODO: Navigate to add account screen
          }}
        >
          <View className="size-10 items-center justify-center">
            <View className="border-border bg-muted/50 size-7 items-center justify-center rounded-full border border-dashed">
              <Icon as={PlusIcon} className="size-5" />
            </View>
          </View>
          <Text>Add account</Text>
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function UserAvatar({
  className,
  user,
  ...props
}: Omit<React.ComponentProps<typeof Avatar>, "alt"> & { user: User }) {
  return (
    <Avatar
      alt={`${user.user.name}'s avatar`}
      className={cn("size-8", className)}
      {...props}
    >
      <AvatarImage source={{ uri: user.user.photo as string }} />
      <AvatarFallback>
        <Text>{user.user.name}</Text>
      </AvatarFallback>
    </Avatar>
  );
}
