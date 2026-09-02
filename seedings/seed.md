# BITS Pilani Election Prediction Markets (Seed Specification)

This document specifies all **37 official election markets** for the BITS Pilani Elections:
- **SU Executive (President, GenSec) & D-Rep**: Election Commission ([ecbits.com](https://ecbits.com))
- **Hostel Representatives (H-Rep)**: Election Commission ([ecbits.com](https://ecbits.com))
- **Mess Representatives (M-Rep)**: SSMS Election Commission (SSMS EC)
- **Hostel Sports Representatives (HSR)**: Sports Financial Committee (SFC)

---

## 📋 Summary of Markets

| # | Market Title | Slug | Category | Outcomes / Candidates | Liquidity ($b$) | Proposed Closes At |
|---|---|---|---|---|---|---|
| 1 | **Students' Union President** | `su-president-2026` | `SU Election` | 4 Candidates + NOTA (5) | 6,000 | Polling Close |
| 2 | **Students' Union General Secretary** | `su-gensec-2026` | `SU Election` | 4 Candidates + NOTA (5) | 6,000 | Polling Close |
| 3 | **Day Scholar Representative (D-Rep)** | `drep-2026` | `Day Scholar Representative` | 3 Candidates + NOTA (4) | 3,000 | Polling Close |
| 4 | **Ashok Bhawan H-Rep** | `hrep-ashok-2026` | `Hostel Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 5 | **Bhagirath Bhawan H-Rep** | `hrep-bhagirath-2026` | `Hostel Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 6 | **Budh Bhawan H-Rep** | `hrep-budh-2026` | `Hostel Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 7 | **CVR Bhawan H-Rep** | `hrep-cvr-2026` | `Hostel Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 8 | **Gandhi Bhawan H-Rep** | `hrep-gandhi-2026` | `Hostel Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 9 | **Krishna Bhawan H-Rep** | `hrep-krishna-2026` | `Hostel Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 10 | **Malviya Bhawan H-Rep** | `hrep-malviya-2026` | `Hostel Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 11 | **Meera Bhawan H-Rep** | `hrep-meera-2026` | `Hostel Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 12 | **Ram Bhawan H-Rep** | `hrep-ram-2026` | `Hostel Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 13 | **Rana Pratap Bhawan H-Rep** | `hrep-rana-pratap-2026` | `Hostel Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 14 | **Shankar Bhawan H-Rep** | `hrep-shankar-2026` | `Hostel Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 15 | **Vishwakarma Bhawan H-Rep** | `hrep-vishwakarma-2026` | `Hostel Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 16 | **Vyas Bhawan H-Rep** | `hrep-vyas-2026` | `Hostel Representative` | 6 Candidates + NOTA (7) | 3,000 | Polling Close |
| 17 | **VKB Mess M-Rep** | `mrep-vkb-2026` | `Mess Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 18 | **CVR Mess M-Rep** | `mrep-cvr-2026` | `Mess Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 19 | **RPA Mess M-Rep** | `mrep-rpa-2026` | `Mess Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 20 | **KG Mess M-Rep** | `mrep-kg-2026` | `Mess Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 21 | **SV Mess M-Rep** | `mrep-sv-2026` | `Mess Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 22 | **RB Mess M-Rep** | `mrep-rb-2026` | `Mess Representative` | 4 Candidates + NOTA (5) | 3,000 | Polling Close |
| 23 | **MAL Mess M-Rep** | `mrep-mal-2026` | `Mess Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 24 | **SR Mess M-Rep** | `mrep-sr-2026` | `Mess Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 25 | **Meera Mess M-Rep** | `mrep-meera-2026` | `Mess Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 26 | **Ashok Bhawan HSR** | `hsr-ashok-2026` | `Hostel Sports Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 27 | **Bhagirath Bhawan HSR** | `hsr-bhagirath-2026` | `Hostel Sports Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 28 | **Budh Bhawan HSR** | `hsr-budh-2026` | `Hostel Sports Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 29 | **CVR Bhawan HSR** | `hsr-cvr-2026` | `Hostel Sports Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 30 | **Gandhi Bhawan HSR** | `hsr-gandhi-2026` | `Hostel Sports Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 31 | **Krishna Bhawan HSR** | `hsr-krishna-2026` | `Hostel Sports Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 32 | **Meera Bhawan HSR** | `hsr-meera-2026` | `Hostel Sports Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 33 | **Ram Bhawan HSR** | `hsr-ram-2026` | `Hostel Sports Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 34 | **Rana Pratap Bhawan HSR** | `hsr-rana-pratap-2026` | `Hostel Sports Representative` | 2 Candidates + NOTA (3) | 2,500 | Polling Close |
| 35 | **Shankar Bhawan HSR** | `hsr-shankar-2026` | `Hostel Sports Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |
| 36 | **Vishwakarma Bhawan HSR** | `hsr-vishwakarma-2026` | `Hostel Sports Representative` | 1 Candidate + NOTA (2) | 2,000 | Polling Close |
| 37 | **Vyas Bhawan HSR** | `hsr-vyas-2026` | `Hostel Sports Representative` | 3 Candidates + NOTA (4) | 2,500 | Polling Close |

---

## 🏛️ Detailed Market Definitions

### 1. Students' Union President
- **Slug**: `su-president-2026`
- **Question**: `Who will win the BITS Pilani Students' Union President election?`
- **Category**: `SU Election`
- **Liquidity Parameter ($b$)**: `6000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com / SWD Notice Board)`
- **Description**: `Resolves to the candidate officially declared as the elected President of the Students' Union for the 2026 term by the Election Commission, BITS Pilani. If NOTA receives the plurality or no candidate is elected, this market resolves to 'None of the Above'.`
- **Outcomes**:
  1. `Anirudh Jyothiraditya Panguluri`
  2. `Dhaval Rakesh Bothra`
  3. `Pulkit Bhardwaj`
  4. `Vansh Malik`
  5. `None of the Above`

---

### 2. Students' Union General Secretary
- **Slug**: `su-gensec-2026`
- **Question**: `Who will win the BITS Pilani Students' Union General Secretary election?`
- **Category**: `SU Election`
- **Liquidity Parameter ($b$)**: `6000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com / SWD Notice Board)`
- **Description**: `Resolves to the candidate officially declared as the elected General Secretary of the Students' Union for the 2026 term by the Election Commission, BITS Pilani. If NOTA receives the plurality or no candidate is elected, this market resolves to 'None of the Above'.`
- **Outcomes**:
  1. `Kushal Poosala`
  2. `Moksh Goel`
  3. `Pratyush Goenka`
  4. `Rajay Vardhan Rai`
  5. `None of the Above`

---

### 3. Day Scholar Representative (D-Rep)
- **Slug**: `drep-2026`
- **Question**: `Who will win the BITS Pilani Day Scholar Representative (D-Rep) election?`
- **Category**: `Day Scholar Representative`
- **Liquidity Parameter ($b$)**: `3000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com / SWD Notice Board)`
- **Description**: `Resolves to the candidate officially declared as the elected Day Scholar Representative by the Election Commission, BITS Pilani. If NOTA receives the plurality, resolves to 'None of the Above'.`
- **Outcomes**:
  1. `Krishna Sharma`
  2. `Mohit Singh Bhati`
  3. `Vansh Lahora`
  4. `None of the Above`

---

### 4. Ashok Bhawan Hostel Representative
- **Slug**: `hrep-ashok-2026`
- **Question**: `Who will win the Ashok Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Ashok Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Aryam Aman`
  2. `Kshitij Maheshwari`
  3. `None of the Above`

---

### 5. Bhagirath Bhawan Hostel Representative
- **Slug**: `hrep-bhagirath-2026`
- **Question**: `Who will win the Bhagirath Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Bhagirath Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Anurodh Sahu`
  2. `Ishan Garg`
  3. `Omkar Raju Thote`
  4. `None of the Above`

---

### 6. Budh Bhawan Hostel Representative
- **Slug**: `hrep-budh-2026`
- **Question**: `Who will win the Budh Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Budh Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Ansh Agarwal`
  2. `None of the Above`

---

### 7. CVR Bhawan Hostel Representative
- **Slug**: `hrep-cvr-2026`
- **Question**: `Who will win the CVR Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for CVR Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Arin Samant`
  2. `Shreyash Jha`
  3. `None of the Above`

---

### 8. Gandhi Bhawan Hostel Representative
- **Slug**: `hrep-gandhi-2026`
- **Question**: `Who will win the Gandhi Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Gandhi Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Arsh Sood`
  2. `Kritanshu Jaiswal`
  3. `None of the Above`

---

### 9. Krishna Bhawan Hostel Representative
- **Slug**: `hrep-krishna-2026`
- **Question**: `Who will win the Krishna Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Krishna Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Anuj Miglani`
  2. `Daksh Singhal`
  3. `None of the Above`

---

### 10. Malviya Bhawan Hostel Representative
- **Slug**: `hrep-malviya-2026`
- **Question**: `Who will win the Malviya Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Malviya Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Ajay Sehrawat`
  2. `None of the Above`

---

### 11. Meera Bhawan Hostel Representative
- **Slug**: `hrep-meera-2026`
- **Question**: `Who will win the Meera Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Meera Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Bhoomika Santosh Avadhani`
  2. `None of the Above`

---

### 12. Ram Bhawan Hostel Representative
- **Slug**: `hrep-ram-2026`
- **Question**: `Who will win the Ram Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Ram Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Atrey Raj Singh`
  2. `Laksh Khetrapal`
  3. `Rudra Mohit`
  4. `None of the Above`

---

### 13. Rana Pratap Bhawan Hostel Representative
- **Slug**: `hrep-rana-pratap-2026`
- **Question**: `Who will win the Rana Pratap Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Rana Pratap Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Aryan Nair`
  2. `Nishque Sanodiya`
  3. `Shrey Dhorajiya`
  4. `None of the Above`

---

### 14. Shankar Bhawan Hostel Representative
- **Slug**: `hrep-shankar-2026`
- **Question**: `Who will win the Shankar Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Shankar Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Utsav Relan`
  2. `None of the Above`

---

### 15. Vishwakarma Bhawan Hostel Representative
- **Slug**: `hrep-vishwakarma-2026`
- **Question**: `Who will win the Vishwakarma Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Vishwakarma Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Anagh Kaushik`
  2. `Avi Dubey`
  3. `Priyanshu Satpathy`
  4. `None of the Above`

---

### 16. Vyas Bhawan Hostel Representative
- **Slug**: `hrep-vyas-2026`
- **Question**: `Who will win the Vyas Bhawan Hostel Representative (H-Rep) election?`
- **Category**: `Hostel Representative`
- **Liquidity Parameter ($b$)**: `3000`
- **Resolution Source**: `Official declaration and notification by the Election Commission, BITS Pilani (ecbits.com)`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Representative for Vyas Bhawan by the Election Commission, BITS Pilani.`
- **Outcomes**:
  1. `Arnav Jain`
  2. `Jaideep Rankawat`
  3. `Manas Agrawal`
  4. `Raman Gupta`
  5. `Shashank Bansal`
  6. `Vinayak Raj`
  7. `None of the Above`

---

### 17. VKB Mess Representative
- **Slug**: `mrep-vkb-2026`
- **Question**: `Who will win the VKB Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for VKB Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Kartikay Kukreja`
  2. `Suyash Tyagi`
  3. `None of the Above`

---

### 18. CVR Mess Representative
- **Slug**: `mrep-cvr-2026`
- **Question**: `Who will win the CVR Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for CVR Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Sinthoju Mohan Kumar`
  2. `Yashvardhan Singroha`
  3. `None of the Above`

---

### 19. RPA Mess Representative
- **Slug**: `mrep-rpa-2026`
- **Question**: `Who will win the RPA Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for RPA Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Manan Todi`
  2. `Kavish`
  3. `Krishna Pankajkumar Bhalodiya`
  4. `None of the Above`

---

### 20. KG Mess Representative
- **Slug**: `mrep-kg-2026`
- **Question**: `Who will win the KG Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for KG Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Arnav Gupta`
  2. `Vedansh Sharma`
  3. `None of the Above`

---

### 21. SV Mess Representative
- **Slug**: `mrep-sv-2026`
- **Question**: `Who will win the SV Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for SV Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Varenya Vyas`
  2. `Patrank Rai`
  3. `Abhishek Kumar`
  4. `None of the Above`

---

### 22. RB Mess Representative
- **Slug**: `mrep-rb-2026`
- **Question**: `Who will win the RB Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `3000`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for RB Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Rishabh Dahiya`
  2. `Vishva Vardhan Kapur`
  3. `Anmol Anand`
  4. `Garvit Verma`
  5. `None of the Above`

---

### 23. MAL Mess Representative
- **Slug**: `mrep-mal-2026`
- **Question**: `Who will win the MAL Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for MAL Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Eshan Ratnesh Srivastava`
  2. `None of the Above`

---

### 24. SR Mess Representative
- **Slug**: `mrep-sr-2026`
- **Question**: `Who will win the SR Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for SR Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Rajesh Yerni`
  2. `None of the Above`

---

### 25. Meera Mess Representative
- **Slug**: `mrep-meera-2026`
- **Question**: `Who will win the Meera Mess Representative (M-Rep) election?`
- **Category**: `Mess Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SSMS Election Commission (SSMS EC), BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Mess Representative for Meera Mess by the SSMS Election Commission (SSMS EC), BITS Pilani.`
- **Outcomes**:
  1. `Vidhi Lohia`
  2. `None of the Above`

---

### 26. Ashok Bhawan Hostel Sports Representative
- **Slug**: `hsr-ashok-2026`
- **Question**: `Who will win the Ashok Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Ashok Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Piyush Kholiya`
  2. `None of the Above`

---

### 27. Bhagirath Bhawan Hostel Sports Representative
- **Slug**: `hsr-bhagirath-2026`
- **Question**: `Who will win the Bhagirath Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Bhagirath Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Hem Shah`
  2. `Sanjay Srinivasan`
  3. `None of the Above`

---

### 28. Budh Bhawan Hostel Sports Representative
- **Slug**: `hsr-budh-2026`
- **Question**: `Who will win the Budh Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Budh Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Adheet Agrawal`
  2. `Aditya Maheshwary`
  3. `None of the Above`

---

### 29. CVR Bhawan Hostel Sports Representative
- **Slug**: `hsr-cvr-2026`
- **Question**: `Who will win the CVR Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for CVR Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Japjeetsingh Khalsa`
  2. `Medhansh Sharma`
  3. `None of the Above`

---

### 30. Gandhi Bhawan Hostel Sports Representative
- **Slug**: `hsr-gandhi-2026`
- **Question**: `Who will win the Gandhi Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Gandhi Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Hitesh P S`
  2. `None of the Above`

---

### 31. Krishna Bhawan Hostel Sports Representative
- **Slug**: `hsr-krishna-2026`
- **Question**: `Who will win the Krishna Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Krishna Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Harsh Singh`
  2. `None of the Above`

---

### 32. Meera Bhawan Hostel Sports Representative
- **Slug**: `hsr-meera-2026`
- **Question**: `Who will win the Meera Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Meera Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Navya Mangal`
  2. `None of the Above`

---

### 33. Ram Bhawan Hostel Sports Representative
- **Slug**: `hsr-ram-2026`
- **Question**: `Who will win the Ram Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Ram Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Kavya Gupta`
  2. `None of the Above`

---

### 34. Rana Pratap Bhawan Hostel Sports Representative
- **Slug**: `hsr-rana-pratap-2026`
- **Question**: `Who will win the Rana Pratap Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Rana Pratap Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Aryan Gupta`
  2. `Aditya Rai`
  3. `None of the Above`

---

### 35. Shankar Bhawan Hostel Sports Representative
- **Slug**: `hsr-shankar-2026`
- **Question**: `Who will win the Shankar Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Shankar Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Kotra Keshav Gupta`
  2. `Panth Vora`
  3. `Anant Kumar`
  4. `None of the Above`

---

### 36. Vishwakarma Bhawan Hostel Sports Representative
- **Slug**: `hsr-vishwakarma-2026`
- **Question**: `Who will win the Vishwakarma Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2000`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Vishwakarma Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Subham Jalan`
  2. `None of the Above`

---

### 37. Vyas Bhawan Hostel Sports Representative
- **Slug**: `hsr-vyas-2026`
- **Question**: `Who will win the Vyas Bhawan Hostel Sports Representative (HSR) election?`
- **Category**: `Hostel Sports Representative`
- **Liquidity Parameter ($b$)**: `2500`
- **Resolution Source**: `Official declaration and notification by the SFC, BITS Pilani`
- **Description**: `Resolves to the candidate officially declared as the elected Hostel Sports Representative for Vyas Bhawan by the SFC, BITS Pilani.`
- **Outcomes**:
  1. `Prakhar Sarawaga`
  2. `Pratham Shishir`
  3. `Hardik Chhabra`
  4. `None of the Above`


