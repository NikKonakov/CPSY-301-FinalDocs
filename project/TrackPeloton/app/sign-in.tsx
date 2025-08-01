import { Text, View, StyleSheet } from 'react-native'
import React, { Component } from 'react'

export default function LoginPage() {
    return (
        <View>
            <Text style={styles.text} >Login Page</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    main: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    text: {
        color: "white",
        fontSize: 20,
    }
});