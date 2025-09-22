import React, { useState, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture, Html } from "@react-three/drei";
import * as THREE from "three";
import "./Globe.css"; // import the CSS file

// Convert lat/lng → 3D position on sphere
const latLngToVector3 = (lat: number, lng: number, radius: number) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
};

// Event data
const events = [
  { city: "Denver", country: "USA", lat: 23.7392, lng: -102.9903, type: "past", attendees: 120 },
  { city: "San Francisco", country: "USA", lat: 18.7749, lng: -116.4194, type: "past", attendees: 200 },
  { city: "New York", country: "USA", lat: 23.7128, lng: -78.006, type: "past", attendees: 300 },
  { city: "Cannes", country: "France", lat: 28.5528, lng: 2.0174, type: "past", attendees: 80 },
  { city: "Bangkok", country: "Thailand", lat: -0.7563, lng: 100.5018, type: "past", attendees: 150 },
  { city: "Brussels", country: "Belgium", lat: 35.8503, lng: 4.3517, type: "past", attendees: 60 },
  { city: "Berlin", country: "Germany", lat: 37.52, lng: 11.405, type: "past", attendees: 220 },
  { city: "Seoul", country: "Korea", lat: 18.5665, lng: 128.978, type: "upcoming", attendees: 'TBA' },
  { city: "Buenos Aires", country: "Argentina", lat: -40.6037, lng: -66.3816, type: "upcoming", attendees: 'TBA' },
];

// Country flag images
const countryImages: Record<string, string> = {
  USA: "/countries/usa.png",
  France: "/countries/france.png",
  Thailand: "/countries/thailand.png",
  Belgium: "/countries/belgium.png",
  Germany: "/countries/germany.png",
  Korea: "/countries/korea.png",
  Argentina: "/countries/argentina.png",
};

// Popup main images (custom per city)
const popupImages: Record<string, string> = {
  Denver: "/popups/denver.AVIF",
  "San Francisco": "/popups/sanfrancisco.AVIF",
  "New York": "/popups/newyork.AVIF",
  Cannes: "/popups/cannes.AVIF",
  Bangkok: "/popups/bangkok.AVIF",
  Brussels: "/popups/brussels.AVIF",
  Berlin: "/popups/berlin.AVIF",
  Seoul: "/popups/seoul.AVIF",
  "Buenos Aires": "/popups/buenosaires.AVIF",
};

const eventLinks: Record<string, string | null> = {
  Denver: "https://luma.com/o2446knk?locale=en-GB",
  "San Francisco": "https://luma.com/ethereum-10y-sanfrancisco?locale=en-GB",
  "New York": "https://luma.com/yb17pn9g?locale=en-GB",
  Cannes: "https://luma.com/h0lmohx9?locale=en-GB",
  Bangkok: "https://luma.com/sequencing_day?locale=en-GB",
  Brussels: "https://luma.com/ud8p6oww?locale=en-GB",
  Berlin: "https://luma.com/u407uyxp?locale=en-GB",
  Seoul: "https://luma.com/h9uxi7c1?locale=en-GB",
  "Buenos Aires": null, // no link available
  };


// Attendees icon
const attendeesIcon = "/icons/attendees.png";

// Earth component
// Earth component
const Earth = ({ onSelect }: { onSelect: (event: any, pos: THREE.Vector3) => void }) => {
  const earthTexture = useTexture("/map.png");
  const radius = 2;

  return (
    <group>
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshStandardMaterial map={earthTexture} />
      </mesh>

      {events.map((event, i) => {
        const pos = latLngToVector3(event.lat, event.lng, radius + 0.05);
        return (
          <group key={i} position={pos}>
            <Html center occlude zIndexRange={[0, 0]}>
              <img
                src={countryImages[event.country]}
                alt={event.country}
                className={`country-marker ${event.type === "upcoming" ? "upcoming" : "past"}`}
                style={{ cursor: "pointer", pointerEvents: "auto" }}
                onClick={(e) => {
                  e.stopPropagation(); // prevent 3D click propagation
                  onSelect(event, pos); // show popup
                }}
              />
            </Html>
          </group>
        );
      })}
    </group>
  );
};

// Popup component
const Popup = ({
  event,
  onPrev,
  onNext,
  onClose,
}: {
  event: any;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}) => {
  if (!event) return null;

  // Add a date for each event (example dates)
  const eventDates: Record<string, string> = {
    Denver: "March 2024",
    "San Francisco": "April, 2024",
    "New York": "May, 2024",
    Cannes: "June, 2024",
    Bangkok: "July, 2024",
    Brussels: "August, 2024",
    Berlin: "September, 2024",
    Seoul: "22 September, 2025",
    "Buenos Aires": "TBA",
  };


  
  // const attendeesText =
    event.city === "Seoul" || event.city === "Buenos Aires"
      ? "TBA"
      : `${event.attendees} attendees`;

  return (
    <div className="popup">
      {/* Cancel / close icon */}
      <img src="/icons/cancel.png" alt="Close" className="popup-cancel" onClick={onClose} />

      <img src="/icons/left.png" alt="Previous" className="popup-arrow" onClick={onPrev} />

      <div className="popup-content">
  <img src={popupImages[event.city]} alt={event.city} className="popup-main-image" />
  <div style={{ fontSize: "14px", color: "#9aa7b2" }}>{event.type.toUpperCase()}</div>

  {/* City and country together with flag */}
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", margin: "5px 0" }}>
    <span>{`${event.city}, ${event.country}`}</span>
    <img src={countryImages[event.country]} alt={event.country} className="popup-flag" />
  </div>

  {/* Attendees */}
  <div
    className="popup-attendees"
    style={{
      marginTop: "8px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
    }}
  >
    <img src={attendeesIcon} alt="attendees" />
    <span>
      {event.city === "Seoul" || event.city === "Buenos Aires"
        ? "TBA"
        : `${event.attendees} attendees`}
    </span>
  </div>

  {/* Event date with icon */}
  <div
    className="popup-date"
    style={{
      marginTop: "8px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
    }}
  >
    <img src="/icons/date.png" alt="Date" className="date-icon" />
    <span>{eventDates[event.city]}</span>
  </div>

{/* Event link */}
{eventLinks[event.city] && (
  <div
    style={{
      marginTop: "8px",
      display: "flex",
      justifyContent: "center",
      fontSize: "14px",
    }}
  >
    <a
      href={eventLinks[event.city]!}
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "#f0e89D", textDecoration: "underline" }}
    >
      Event Details
    </a>
  </div>
)}

</div>

      <img src="/icons/right.png" alt="Next" className="popup-arrow" onClick={onNext} />
    </div>
  );
};

const Globe: React.FC = () => {
  const initialIndex = events.findIndex((e) => e.city === "Seoul");
  const [selectedIndex, setSelectedIndex] = useState(initialIndex >= 0 ? initialIndex : 0);
  const [showPopup, setShowPopup] = useState(true);
  const [camera, setCamera] = useState<THREE.Camera | null>(null);
  const [audioStarted, setAudioStarted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

   const selectedEvent = events[selectedIndex];
  const selectedPos = latLngToVector3(selectedEvent.lat, selectedEvent.lng, 2.05);


  const animateCameraTo = (targetPos: THREE.Vector3, duration = 1000) => {
    if (!camera) return;
    const startPos = camera.position.clone();
    const startTime = performance.now();
  
    const animate = (time: number) => {
      const elapsed = time - startTime;
      const t = Math.min(elapsed / duration, 1); // 0 → 1
  
      camera.position.lerpVectors(startPos, targetPos, t);
      camera.lookAt(latLngToVector3(selectedEvent.lat, selectedEvent.lng, 2.05));
  
      if (t < 1) {
        requestAnimationFrame(animate);
      }
    };
  
    requestAnimationFrame(animate);
  };


  const goNext = () => {
    setSelectedIndex((prev) => {
      const nextIndex = (prev + 1) % events.length;
      const nextEvent = events[nextIndex];
      const nextPos = latLngToVector3(nextEvent.lat, nextEvent.lng, 2.05).clone().normalize().multiplyScalar(9);
      animateCameraTo(nextPos);
      return nextIndex;
    });
  };
  
  const goPrev = () => {
    setSelectedIndex((prev) => {
      const prevIndex = (prev - 1 + events.length) % events.length;
      const prevEvent = events[prevIndex];
      const prevPos = latLngToVector3(prevEvent.lat, prevEvent.lng, 2.05).clone().normalize().multiplyScalar(9);
      animateCameraTo(prevPos);
      return prevIndex;
    });
  };
  // const closePopup = () => setShowPopup(false);


// Initialize background music
useEffect(() => {
  audioRef.current = new Audio("/audio/background.mp3"); // replace with your path
  audioRef.current.loop = true;
  audioRef.current.volume = 0.3;

  return () => {
    audioRef.current?.pause();
    audioRef.current = null;
  };
}, []);

// Function to start audio on first user interaction
const startAudio = () => {
  if (audioRef.current && !audioStarted) {
    audioRef.current.play().catch(() => {
      console.log("Audio play blocked, user interaction needed");
    });
    setAudioStarted(true);
  }
};

useEffect(() => {
  // Listen for first click or touch to start music
  const handleInteraction = () => startAudio();
  window.addEventListener("click", handleInteraction, { once: true });
  window.addEventListener("touchstart", handleInteraction, { once: true });

  return () => {
    window.removeEventListener("click", handleInteraction);
    window.removeEventListener("touchstart", handleInteraction);
  };
}, [audioStarted]);

  useEffect(() => {
    if (camera && selectedPos) {
      const direction = selectedPos.clone().normalize().multiplyScalar(9);
      camera.position.copy(direction);
      camera.lookAt(selectedPos);
    }
  }, [camera, selectedPos]);

  return (
    <div className="globe-container">
      {/* Fixed top-left logo */}
  <img src="/logo.png" alt="Logo" className="fixed-logo" />

  
      <Canvas camera={{ position: [0, 0, 4], fov: 50 }} onCreated={({ camera }) => setCamera(camera)}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1} />

        <Earth
          onSelect={(event) => {
            const index = events.indexOf(event);
            if (index >= 0) {
              setSelectedIndex(index);
              setShowPopup(true); // show popup on marker click
            }
          }}
        />

        <OrbitControls enableZoom enableRotate enablePan />
      </Canvas>
{/* 
      {showPopup && selectedEvent && (
        <Popup event={selectedEvent} onPrev={goPrev} onNext={goNext} onClose={closePopup} />
      )} */}

{showPopup && selectedEvent && (
  <Popup
    // key={selectedEvent.city + (showPopup ? "-open" : "-closed")} // ✅ unique key forces remount
    event={selectedEvent}
    onPrev={goPrev}
    onNext={goNext}
    onClose={() => setShowPopup(false)} // Cancel hides popup
  />
)}
    </div>
  );
};

export default Globe;
