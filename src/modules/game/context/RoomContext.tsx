/**
 * Room context — holds current multiplayer room code and room state.
 * When game starts from GameSetupScreen, we set roomCode so TerritoryMapScreen can run in room mode.
 */
import React, { createContext, useContext, useState, useCallback } from 'react';
import type { GameRoom } from '../types';

interface RoomContextValue {
    roomCode: string | null;
    setRoomCode: (code: string | null) => void;
    room: GameRoom | null;
    setRoom: (room: GameRoom | null) => void;
    /** Leave room (clear code and room). */
    leaveRoom: () => void;
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function RoomProvider({ children }: { children: React.ReactNode }) {
    const [roomCode, setRoomCodeState] = useState<string | null>(null);
    const [room, setRoom] = useState<GameRoom | null>(null);

    const setRoomCode = useCallback((code: string | null) => {
        setRoomCodeState(code);
        if (!code) setRoom(null);
    }, []);

    const leaveRoom = useCallback(() => {
        setRoomCodeState(null);
        setRoom(null);
    }, []);

    const value: RoomContextValue = {
        roomCode,
        setRoomCode,
        room,
        setRoom,
        leaveRoom,
    };

    return (
        <RoomContext.Provider value={value}>
            {children}
        </RoomContext.Provider>
    );
}

export function useRoom(): RoomContextValue {
    const ctx = useContext(RoomContext);
    if (!ctx) throw new Error('useRoom must be used within RoomProvider');
    return ctx;
}

export function useRoomOptional(): RoomContextValue | null {
    return useContext(RoomContext);
}
