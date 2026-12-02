package com.coffee_shop.backEnd.DTO;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SongItemDTO {
    String songId;
    String videoId;
    String title;
    String orderedBy;
    String orderedByUsername;
    Long startedAt;
}
