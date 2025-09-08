import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const conversations = [
	{
		id: 1,
		name: "Team 1",
		lastMessage: "Rest well everyone, tomorrow is a recovery ride",
		time: "7:15 PM",
		avatarColor: "#a5b4fc", // indigo-300
		unreadCount: 4,
	},
	{
		id: 2,
		name: "Liu Wei",
		lastMessage: "How'd the session go for you today?",
		time: "3:56 PM",
		avatarColor: "#6ee7b7", // green-300
		unreadCount: 0,
	},
	{
		id: 3,
		name: "Sofia Kim",
		lastMessage: "No, I'm not feeling well :(",
		time: "11:34 AM",
		avatarColor: "#f9a8d4", // pink-300
		unreadCount: 1,
	},
];

type AvatarProps = { name: string; color: string };
function Avatar({ name, color }: AvatarProps) {
	const initial = name[0].toUpperCase();
	return (
		<View style={[styles.avatar, { backgroundColor: color }]}>
			<Text style={styles.avatarText}>{initial}</Text>
		</View>
	);
}

export default function Messenger() {
	const router = useRouter();
	const navItems: Array<{
		name: string;
		route: any;
		icon: keyof typeof FontAwesome.glyphMap;
	}> = [
		{ name: "home", route: "/(app)", icon: "home" },
		{ name: "calendar", route: "/(app)/calendar", icon: "calendar" },
		{ name: "performance", route: "/(app)/performance", icon: "line-chart" },
		{ name: "messenger", route: "/(app)/messenger", icon: "comments" },
	];
	const currentRoute = "/(app)/messenger";
	const activeColor = "#4B7B7C";
	const inactiveColor = "#7c8a9a";

	return (
		<View style={styles.container}>
			{/* Header */}
			<View style={styles.header}>
				<Text style={styles.headerText}>Messenger</Text>
				<TouchableOpacity onPress={() => router.push('/(app)/new-chat')}>
					<FontAwesome name="edit" size={22} color={activeColor} />
				</TouchableOpacity>
			</View>
			{/* Conversation List */}
			<ScrollView style={styles.scrollView}>
				{conversations.map((conv) => (
					<TouchableOpacity
						key={conv.id}
						style={styles.row}
						onPress={() => router.push({ pathname: '/(app)/chat/[id]', params: { id: conv.id, name: conv.name } })}
					>
						<Avatar name={conv.name} color={conv.avatarColor} />
						<View style={styles.rowTextContainer}>
							<Text style={styles.name}>{conv.name}</Text>
							<Text
								style={styles.lastMessage}
								numberOfLines={1}
							>
								{conv.lastMessage}
							</Text>
						</View>
						<View style={styles.rowRight}>
							<Text style={styles.time}>{conv.time}</Text>
							{conv.unreadCount > 0 && (
								<View style={styles.unreadCountContainer}>
									<Text style={styles.unreadCountText}>{conv.unreadCount}</Text>
								</View>
							)}
						</View>
					</TouchableOpacity>
				))}
			</ScrollView>
			{/* Bottom Navigation - icons only, highlight active */}
			<View style={styles.bottomNavIcons}>
				{navItems.map((item) => (
					<TouchableOpacity
						key={item.name}
						style={styles.navIconItem}
						onPress={() => router.replace(item.route as any)}
					>
						<FontAwesome
							size={36}
							name={item.icon}
							color={currentRoute === item.route ? activeColor : inactiveColor}
						/>
					</TouchableOpacity>
				))}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#f9fafb",
	},
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingHorizontal: 20,
		paddingVertical: 18,
		backgroundColor: "#fff",
		borderBottomWidth: 1,
		borderBottomColor: "#e5e7eb",
	},
	headerText: {
		fontSize: 22,
		fontWeight: "bold",
		color: "#222",
	},
	scrollView: {
		flex: 1,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: 20,
		paddingVertical: 16,
		backgroundColor: "#fff",
		borderBottomWidth: 1,
		borderBottomColor: "#f3f4f6",
	},
	avatar: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	avatarText: {
		color: "#fff",
		fontWeight: "bold",
		fontSize: 20,
	},
	rowTextContainer: {
		flex: 1,
		marginLeft: 16,
	},
	name: {
		fontWeight: "600",
		fontSize: 16,
		color: "#222",
		marginBottom: 2,
	},
	lastMessage: {
		color: "#6b7280",
		fontSize: 14,
	},
	rowRight: {
		alignItems: "flex-end",
		marginLeft: 12,
	},
	time: {
		fontSize: 12,
		color: "#9ca3af",
		marginBottom: 6,
	},
	unreadCountContainer: {
		minWidth: 18,
		paddingHorizontal: 6,
		height: 18,
		borderRadius: 9,
		backgroundColor: "#2563eb",
		alignItems: "center",
		justifyContent: "center",
		marginTop: 2,
	},
	unreadCountText: {
		color: "#fff",
		fontWeight: "bold",
		fontSize: 12,
	},
		bottomNavIcons: {
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "space-between",
			paddingHorizontal: 40,
			paddingVertical: 24,
			backgroundColor: "#fff",
			borderTopWidth: 1,
			borderTopColor: "#e5e7eb",
			height: 80,
		},
	navIconItem: {
		flex: 1,
		alignItems: "center",
	},
});

