


export const getCurrentTimeOfDay = () =>{
    const currentTime = new Date().getHours();
    if (currentTime >= 6 && currentTime < 12){
        return "Morning"
    }else  if(currentTime >= 12 && currentTime < 18){
        return "Day"
    }else if(currentTime >= 18 && currentTime < 22){
        return "Night"
    }
}